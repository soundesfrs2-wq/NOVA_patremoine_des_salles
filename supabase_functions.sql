CREATE OR REPLACE FUNCTION public.check_booking_conflicts(p_room_id integer, p_start_time timestamp with time zone, p_end_time timestamp with time zone, p_headcount integer, p_equipment_ids integer[])
 RETURNS TABLE(conflict_type text, details text)
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_room_status   TEXT;
    v_room_capacity INTEGER;
    v_missing_equip INTEGER[];
BEGIN
    -- 1. فحص وجود القاعة + حالتها + سعتها
    SELECT status, max_capacity        
    INTO v_room_status, v_room_capacity
    FROM room 
    WHERE id = p_room_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT 'ROOM_NOT_FOUND'::TEXT, 'Room does not exist'::TEXT;
        RETURN;
    END IF;

    -- 1a. القاعة في maintenance؟
    IF v_room_status = 'maintenance' THEN
        RETURN QUERY SELECT 'ROOM_IN_MAINTENANCE'::TEXT, 'Room is under maintenance'::TEXT;
    END IF;

    -- 1b. عدد الحضور > السعة القصوى؟
    IF p_headcount > v_room_capacity THEN
        RETURN QUERY SELECT 'CAPACITY_EXCEEDED'::TEXT,
                            format('Headcount %s exceeds capacity %s', p_headcount, v_room_capacity);
    END IF;

    -- 2. فحص التجهيزات الناقصة
    IF p_equipment_ids IS NOT NULL AND array_length(p_equipment_ids, 1) > 0 THEN
        SELECT ARRAY(
            SELECT req.eid 
            FROM unnest(p_equipment_ids) AS req(eid)
            WHERE req.eid NOT IN (
                SELECT re.equipment_id 
                FROM room_equipment re 
                WHERE re.room_id = p_room_id
            )
        ) INTO v_missing_equip;

        IF array_length(v_missing_equip, 1) > 0 THEN
            RETURN QUERY SELECT 'MISSING_EQUIPMENT'::TEXT,
                                format('Missing equipment IDs: %s', array_to_string(v_missing_equip, ','));
        END IF;
    END IF;

    -- 3. فحص التداخل الزمني
    RETURN QUERY
    SELECT 'TIME_OVERLAP'::TEXT,
           format('Conflicts with booking #%s (%s → %s)', b.id, b.start_time, b.end_time)
    FROM booking b
    WHERE b.room_id = p_room_id
      AND b.status IN ('REQUESTED', 'CONFIRMED')
      AND b.start_time < p_end_time
      AND b.end_time > p_start_time;
END;
$function$
CREATE OR REPLACE FUNCTION public.create_booking(p_room_id integer, p_requester_id integer, p_start_time timestamp with time zone, p_end_time timestamp with time zone, p_purpose text, p_headcount integer, p_equipment_ids integer[], p_priority_id integer DEFAULT 4)
 RETURNS TABLE(success boolean, booking_id integer, message text)
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_conflict_count   INTEGER;
    v_conflict_msg     TEXT;
    v_new_booking_id   INTEGER;
    v_new_priority     INTEGER;
    v_conflict_record  RECORD;
    v_conflict_priority INTEGER;
BEGIN
    -- 1. جلب رتبة الأولوية للطلب الجديد
    SELECT priority_rank INTO v_new_priority 
    FROM priority_rule WHERE id = p_priority_id;

    -- 2. البحث عن حجوزات متداخلة (وقتياً) في نفس القاعة
    FOR v_conflict_record IN 
        SELECT b.id, b.requester_id, b.priority_id, pr.priority_rank
        FROM booking b
        LEFT JOIN priority_rule pr ON b.priority_id = pr.id
        WHERE b.room_id = p_room_id
          AND b.status IN ('REQUESTED', 'CONFIRMED')
          AND b.start_time < p_end_time
          AND b.end_time > p_start_time
    LOOP
        v_conflict_priority := COALESCE(v_conflict_record.priority_rank, 99);

        -- الحالة أ: الطلب الجديد أولويته أعلى (رقم أصغر) -> إزاحة القديم
        IF v_new_priority < v_conflict_priority THEN
            -- إزاحة الحجز القديم
            UPDATE booking SET status = 'DISPLACED' WHERE id = v_conflict_record.id;
            
            -- إشعار الشخص المُزاح
            INSERT INTO notification (user_id, booking_id, type, message)
            VALUES (
                v_conflict_record.requester_id,
                v_conflict_record.id,
                'DISPLACED',
                format('Votre réservation a été déplacée par une demande prioritaire (ID: %s).', v_conflict_record.id)
            );
            
            -- سجل التدقيق
            INSERT INTO audit_log (actor_id, action, booking_id, details)
            VALUES (
                p_requester_id, 
                'ARBITRATION_TRIGGERED', 
                v_conflict_record.id,
                jsonb_build_object('displaced_booking_id', v_conflict_record.id, 'new_priority', v_new_priority)
            );

        -- الحالة ب: الطلب الجديد أولويته أقل أو مساوية -> رفض فوري (تعارض)
        ELSE
            RETURN QUERY SELECT false, NULL::INTEGER, 
                format('TIME_OVERLAP: Existing booking #%s has higher or equal priority.', v_conflict_record.id);
            RETURN;
        END IF;
    END LOOP;

    -- 3. التحقق من باقي التعارضات (سعة، تجهيزات، صيانة)
    SELECT COUNT(*), string_agg(details, ' | ')
    INTO v_conflict_count, v_conflict_msg
    FROM check_booking_conflicts(
        p_room_id, p_start_time, p_end_time, p_headcount, p_equipment_ids
    );

    -- تجاهل خطأ TIME_OVERLAP هنا لأننا عالجناه في الحلقة
    IF v_conflict_count > 0 AND v_conflict_msg NOT LIKE '%TIME_OVERLAP%' THEN
        RETURN QUERY SELECT false, NULL::INTEGER, v_conflict_msg;
        RETURN;
    END IF;

    -- 4. إنشاء الحجز الجديد
    INSERT INTO booking (
        room_id, requester_id, priority_id, 
        start_time, end_time, purpose, headcount, status
    ) VALUES (
        p_room_id, p_requester_id, p_priority_id,
        p_start_time, p_end_time, p_purpose, p_headcount, 'CONFIRMED' -- تأكيد تلقائي إذا رست الأولوية
    ) RETURNING id INTO v_new_booking_id;

    -- 5. التجهيزات
    IF p_equipment_ids IS NOT NULL AND array_length(p_equipment_ids, 1) > 0 THEN
        INSERT INTO booking_equipment (booking_id, equipment_id)
        SELECT v_new_booking_id, unnest(p_equipment_ids);
    END IF;

    RETURN QUERY SELECT true, v_new_booking_id, 'Booking created successfully with priority logic'::TEXT;

EXCEPTION WHEN exclusion_violation THEN
    RETURN QUERY SELECT false, NULL::INTEGER, 'TIME_OVERLAP (Concurrency constraint)';
END;
$function$
CREATE OR REPLACE FUNCTION public.find_alternatives(p_room_id integer, p_start_time timestamp with time zone, p_end_time timestamp with time zone, p_headcount integer, p_equipment_ids integer[])
 RETURNS TABLE(alternative_type text, room_id integer, room_code character varying, start_time timestamp with time zone, end_time timestamp with time zone, message text)
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_duration INTERVAL;
    v_slot RECORD;
    v_slot_count INTEGER := 0;
BEGIN
    v_duration := p_end_time - p_start_time;

    -- 1. اقتراح فترات بديلة في نفس القاعة (نفس اليوم)
    FOR v_slot IN 
        SELECT s as slot_start
        FROM generate_series(p_start_time - INTERVAL '4 hours', p_start_time + INTERVAL '8 hours', INTERVAL '1 hour') s
    LOOP
        -- التحقق من أن الفترة المقترحة لا تتداخل مع أي حجز
        IF NOT EXISTS (
            SELECT 1 FROM booking b 
            WHERE b.room_id = p_room_id 
              AND b.status IN ('REQUESTED', 'CONFIRMED', 'APPROVED')
              AND b.start_time < (v_slot.slot_start + v_duration)
              AND b.end_time > v_slot.slot_start
        ) AND v_slot.slot_start >= p_start_time - INTERVAL '2 hours' THEN 
            
            RETURN QUERY SELECT 
                'SLOT'::TEXT, p_room_id, r.code, v_slot.slot_start, (v_slot.slot_start + v_duration),
                format('Same room, new time: %s', to_char(v_slot.slot_start, 'HH24:MI'))
            FROM room r WHERE r.id = p_room_id;
            
            v_slot_count := v_slot_count + 1;
            
            -- اكتفِ ببديلين من نفس القاعة
            IF v_slot_count >= 2 THEN
                EXIT;
            END IF;
        END IF;
    END LOOP;

    -- 2. اقتراح قاعات بديلة في نفس الوقت
    RETURN QUERY
    SELECT 
        'ROOM'::TEXT, r.id, r.code, p_start_time, p_end_time,
        format('Alternative room: %s (Capacity: %s)', r.code, r.max_capacity)
    FROM room r
    WHERE r.id != p_room_id
      AND r.status = 'available'
      AND r.max_capacity >= p_headcount
      -- التأكد من أن القاعة لا تحتوي على حجز متداخل
      AND NOT EXISTS (
          SELECT 1 FROM booking b 
          WHERE b.room_id = r.id 
            AND b.status IN ('REQUESTED', 'CONFIRMED', 'APPROVED')
            AND b.start_time < p_end_time
            AND b.end_time > p_start_time
      )
    LIMIT 3; -- نكتفي بـ 3 قاعات كحد أقصى

END;
$function$
CREATE OR REPLACE FUNCTION public.update_booking_status(p_booking_id integer, p_new_status character varying, p_actor_id integer, p_reason text DEFAULT NULL::text)
 RETURNS TABLE(success boolean, message text)
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_requester_id INTEGER;
BEGIN
    -- التحقق من أن الحالة الجديدة صالحة
    IF p_new_status NOT IN ('CONFIRMED', 'REFUSED', 'CANCELLED', 'APPROVED') THEN
        RETURN QUERY SELECT false, 'Invalid status'::TEXT;
        RETURN;
    END IF;

    -- جلب صاحب الحجز لإرسال إشعار له
    SELECT requester_id INTO v_requester_id FROM booking WHERE id = p_booking_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Booking not found'::TEXT;
        RETURN;
    END IF;

    -- تحديث الحالة
    UPDATE booking SET status = p_new_status WHERE id = p_booking_id;

    -- إضافة إشعار
    INSERT INTO notification (user_id, booking_id, type, message)
    VALUES (
        v_requester_id, 
        p_booking_id, 
        p_new_status, 
        format('Votre réservation #%s a été %s. Raison: %s', p_booking_id, p_new_status, COALESCE(p_reason, 'Aucune'))
    );

    -- سجل التدقيق
    INSERT INTO audit_log (actor_id, action, booking_id, details)
    VALUES (
        p_actor_id, 
        'STATUS_CHANGED_TO_' || p_new_status, 
        p_booking_id,
        jsonb_build_object('reason', p_reason)
    );

    RETURN QUERY SELECT true, 'Status updated successfully'::TEXT;
END;
$function$

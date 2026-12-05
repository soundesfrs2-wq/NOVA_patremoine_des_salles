
# تحديث وحدة Maintenance & Calendar

تم تحديث وحدة **Maintenance & Calendar** على المنفذ `4004` واختبارها بنجاح عبر `npm test`.

## ملخص التحديثات
* **الآجال والتصعيد التلقائي:** آجال تدخل حسب الاستعجال (`URGENT` 24h / `IMPORTANT` 72h / `NORMAL` 7j)، تصعيد مستوى 1 لمسؤول الصيانة عند تجاوز الأجل، تصعيد مستوى 2 للأمين العام (`N2`) عند مضاعفة الأجل، مع دعم تقديم الساعة عبر `POST /api/v1/clock/advance`.
* **الأعطال المتكررة والتدقيق:** تنبيه تلقائي عند 3 أعطال خلال 30 يوماً على نفس القاعة، وتعطيل القاعة مع حصر الحجوزات المتأثرة (`impactedReservations`)، وتوثيق الحركات في `GET /api/v1/journal`.
* **الإشغال الفعلي والتقويم:** حساب معدل الإشغال المحجوز مقابل الفعلي عبر `GET /api/v1/occupancy/stats` وتحديث حالة الاستخدام عبر `POST /api/v1/reservations/:id/usage`. يستخدم التطوير المحلي بث SSE، بينما تقوم الواجهة المنشورة بالتحديث الدوري.
* **التخزين:** يستخدم التطوير المحلي `data/store.json`. يتطلب Vercel قاعدة PostgreSQL دائمة عبر `DATABASE_URL`.

## التنسيق مع الفريق
يرجى تنسيق ربط أحداث الحجوزات/النداء (`appel`) وحالات التعطل مع الواجهة وبقية الوحدات.
EOF

## Vercel deployment

Set the Vercel project's Root Directory to the repository root (not `frontend`), and its Framework Preset to Vite. The Vercel build command creates the frontend in `frontend/dist`; the `api` functions serve the Express API.

Set `DATABASE_URL` in the Vercel project's environment variables to a persistent PostgreSQL connection string before deploying. Vercel's filesystem is not persistent, so the API returns `503` until this variable is configured. To enable ticket photos, connect a public Vercel Blob store and set its `BLOB_READ_WRITE_TOKEN`; uploads are limited to 512 KB per file and 5 files per ticket.

The frontend uses same-origin `/api/v1` URLs in production. For local development, run the API with `npm start` and the frontend with `npm --prefix frontend run dev`. Optional `VITE_API_BASE_URL` overrides the frontend API base URL at build time.

# LOVA | لوفا

منصة عربية لإعداد المشاريع الجامعية وتنظيمها حسب 24 تخصصاً.

## الواجهة الحالية
- الصفحة الرئيسية تعرض التخصصات، إعداد مشروع جديد، وقائمة المشاريع المحلية.
- صفحة إنشاء المشروع تحفظ الاسم والتخصص والوصف ثم تعيد المستخدم إلى قائمة مشاريعه.
- صفحة `workspace.html` هي مساحة العمل الموحدة الوحيدة قيد التطوير، وتبدّل مجموعات الأدوات وأنماط المستند والموارد بحسب التخصص.
- تمت إضافة قائمة بيئات/برامج مقترحة خاصة بكل تخصص، ويعاد ضبط الاختيار تلقائياً عند الانتقال إلى تخصص آخر. أسماء البيئات لا تعني أن المحركات التجارية أو الخارجية مدمجة؛ يجب ربط كل محرك واختباره قبل وصفه بأنه يعمل.
- تحتوي مساحة العمل على سجل نشاط محلي للإجراءات الأساسية مثل تغيير التخصص والبرنامج وحفظ المشروع.
- مساحة العمل الحالية توفر تحريراً أساسياً للعناصر وحفظاً محلياً وتصدير SVG واستيراد SVG أساسي؛ المحركات التخصصية المتقدمة لا تُعد مدمجة لمجرد وجود ملفاتها، ويجب ربط كل محرك واختباره قبل إعلان اكتماله.
- أزيلت ملفات معاينة الاستوديو السابقة من فرع التطوير لتجنب تعدد واجهات مساحة العمل.

## التشغيل من الشبكات الضعيفة ودون اتصال
- بعد أول زيارة ناجحة، يخزّن Service Worker واجهة البداية وصفحة إنشاء المشروع وملفاتهما الأساسية محلياً، ويمكن فتحهما عند انقطاع الإنترنت.
- كتالوج التخصصات الاحتياطي يضم التخصصات الـ24 ولا يحتاج إلى اتصال Supabase لعرضها.
- لا تُخزَّن استجابات Auth أو قاعدة البيانات الخاصة أو ملفات الحسابات داخل Cache المتصفح.
- تُحزَّم مكتبة Supabase داخل ملفات الموقع أثناء النشر وتُقدَّم من نفس النطاق، فلا يحتاج تحميل واجهة الحساب إلى الوصول إلى CDN خارجي.
- تسجيل الدخول والمزامنة السحابية يتطلبان اتصالاً فعلياً بخدمات Supabase؛ وضع عدم الاتصال لا يوفّر مزامنة أو تسجيل دخول.

## التخزين
- المشاريع تحفظ محلياً في المتصفح عبر IndexedDB مع مسار توافق للبيانات القديمة.
- يمكن تصدير مشروع منفرد أو نسخة احتياطية كاملة بصيغة JSON واستيرادها على جهاز آخر؛ الاستيراد لا يستبدل المشاريع الموجودة ويتقيد بحد الخطة المحلية.
- مزامنة الحساب السحابية منفصلة عن التخزين المحلي، ولا يُعرض أي اتصال على أنه ناجح دون تحقق فعلي.
- صفحة الحساب تدعم إنشاء الحساب وتسجيل الدخول واستعادة كلمة المرور وتغييرها، كما تتيح تفضيلات محلية لكل حساب على الجهاز الحالي (اسم العرض والتخصص المفضل).

## النشر والتحقق
- لوحة المالك تعرض مؤشرات الإدارة وتتطلب التحقق من صلاحية المالك والتحقق بخطوتين وفق إعدادات الخادم.
- النشر عبر GitHub Pages من الفرع `main`.
- فحوصات النشر تتحقق من صحة JavaScript واختبارات المحركات الحالية؛ لم يُدمج فرع مساحة العمل ولم يُنشر إلى الموقع الرئيسي.
- رابط المعاينة: https://zyndawd63-ops.github.io/lova/
- لا تعتمد صفحات LOVA الأساسية على Google Fonts أو CDN خارجي لتحميل مكتبة Supabase؛ يتم تضمين SDK محلياً في حزمة النشر، ويُحمّل الكتالوج عند الحاجة مع رجوع آمن للتخصصات المحلية.

- محرك الأدوات المشتركة للتخصصات (`specialty-tools.js`) محفوظ كملف مستقل، وليس جزءاً من واجهة مساحة العمل المحذوفة.


## Owner console and storage reporting
- The owner console at `owner.html` includes overview, account directory, storage, projects, settings, and security sections. Owner access remains protected by server-side owner membership and AAL2 MFA.
- Storage reporting separates application quota-ledger values (used and reserved bytes) from actual Supabase Storage object sizes read from `storage.objects` metadata and bucket-level totals. It does not claim a provider quota or remaining capacity.
- ImageKit usage is not included in Supabase Storage totals. No global provider capacity percentage is displayed until a verified provider usage source is integrated.
- The owner can update the free-plan quota, maximum file size, project count, retention-days setting, and warning thresholds. Auto expansion remains disabled and the configured monthly spend cap remains zero.
- Expired open upload reservations are reported for review; the dashboard does not delete files or release reservations automatically.
- The migration `20261216035233_add_owner_storage_reconciliation_and_user_directory.sql` adds owner-only, AAL2-protected storage reconciliation and account-directory data.

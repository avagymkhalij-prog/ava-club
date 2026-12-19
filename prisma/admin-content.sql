-- Ava Gym — D1 migration: ScheduleSlot table + seed of static homepage content.
-- Safe: uses CREATE TABLE IF NOT EXISTS / INSERT-if-empty; never drops user/booking tables.

CREATE TABLE IF NOT EXISTS "ScheduleSlot" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "classId" TEXT,
  "classTitle" TEXT NOT NULL DEFAULT '',
  "trainerId" TEXT,
  "trainerName" TEXT NOT NULL DEFAULT '',
  "dayOfWeek" INTEGER NOT NULL DEFAULT 0,
  "dayLabel" TEXT NOT NULL DEFAULT 'شنبه',
  "startTime" TEXT NOT NULL DEFAULT '08:00',
  "endTime" TEXT NOT NULL DEFAULT '09:00',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ScheduleSlot_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "ScheduleSlot_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ScheduleSlot_dayOfWeek_startTime_idx" ON "ScheduleSlot"("dayOfWeek", "startTime");
CREATE INDEX IF NOT EXISTS "ScheduleSlot_classId_idx" ON "ScheduleSlot"("classId");
CREATE INDEX IF NOT EXISTS "ScheduleSlot_trainerId_idx" ON "ScheduleSlot"("trainerId");

-- ---------- Seed trainers (only if Trainer table is empty) ----------
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-zahra-ghasemi', 'خانم زهرا قاسمی', 'مربی کلاس‌های صبح و عصر ایروبیک و یوگا؛ متخصص تمرینات هوازی گروهی.', '/images/trainers/trainer-1.svg', 'ایروبیک، یوگا و ترکیبی ایروبیک'
WHERE NOT EXISTS (SELECT 1 FROM "Trainer");

-- Remaining trainers: insert only if Trainer still has exactly 1 row (just seeded)
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-sadeghi', 'خانم صادقی', 'مربی رسمی فدراسیون تکواندو؛ مدرس سانس صبح و عصر رشته المپیکی تکواندو.', '/images/trainers/trainer-2.svg', 'تکواندو' WHERE (SELECT COUNT(*) FROM "Trainer") = 1;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-fartooti', 'خانم فرتوتی', 'مربی کراس فیت با برنامه‌های WOD متنوع؛ متخصص قدرت، سرعت و استقامت.', '/images/trainers/trainer-3.svg', 'کراس فیت' WHERE (SELECT COUNT(*) FROM "Trainer") = 2;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-hosseini', 'خانم حسینی', 'مربی فیتنس و بدنسازی بانوان و مدرس بانجی ریتم با بندهای الاستیک.', '/images/trainers/trainer-4.svg', 'فیتنس بدنسازی و بانجی ریتم' WHERE (SELECT COUNT(*) FROM "Trainer") = 3;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-manouri', 'خانم مانوری', 'مربی تمرینات تعلیقی TRX و CX؛ متخصص قدرت مرکزی و ثبات بدن.', '/images/trainers/trainer-1.svg', 'TRX و CX' WHERE (SELECT COUNT(*) FROM "Trainer") = 4;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-youseflouei', 'خانم یوسفلوئی', 'مربی ژیمناستیک روزهای زوج؛ متخصص انعطاف‌پذیری، تعادل و حرکات آکروباتیک.', '/images/trainers/trainer-2.svg', 'ژیمناستیک' WHERE (SELECT COUNT(*) FROM "Trainer") = 5;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-sharifi', 'خانم شریفی', 'مربی ژیمناستیک سانس عصر روزهای فرد؛ علاقه‌مند به تربیت ورزشکاران نوجوان.', '/images/trainers/trainer-3.svg', 'ژیمناستیک' WHERE (SELECT COUNT(*) FROM "Trainer") = 6;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-sharifi2', 'آقای شریفی ۲', 'مربی ژیمناستیک؛ همکار تیم آموزشی باشگاه آوا در سانس‌های عصرگاهی.', '/images/trainers/trainer-4.svg', 'ژیمناستیک' WHERE (SELECT COUNT(*) FROM "Trainer") = 7;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-askari', 'خانم عسکری', 'مربی کاراته سبک سخت‌کوش کیوکوشین؛ متخصص دفاع شخصی و استقامت ذهنی.', '/images/trainers/trainer-1.svg', 'کاراته کیوکوشین' WHERE (SELECT COUNT(*) FROM "Trainer") = 8;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-hajizadeh', 'خانم حاجی زاده', 'مربی هنرهای رزمی؛ مدرس کونگ فو و کیک بوکس با تمرینات پد و دفاع شخصی.', '/images/trainers/trainer-2.svg', 'کونگ فو و کیک بوکس' WHERE (SELECT COUNT(*) FROM "Trainer") = 9;
INSERT INTO "Trainer" ("id", "name", "bio", "photoUrl", "specialty")
SELECT 'tr-mohammadi', 'خانم محمدی', 'مربی بادی ریتم ترکیبی (دنس، زومبا، عربی، فارسی، ترکی) روزهای پنجشنبه و جمعه.', '/images/trainers/trainer-3.svg', 'بادی ریتم ترکیبی' WHERE (SELECT COUNT(*) FROM "Trainer") = 10;

-- ---------- Seed classes (only if Class table is empty) ----------
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-yoga', 'yoga', 'یوگا', 'یوگا تعادل میان ذهن و بدن را برقرار می‌کند؛ با تمرینات تنفس، انعطاف‌پذیری و آرامش عمیق، استرس روزمره را کاهش دهید و انرژی مثبت را به زندگی خود بازگردانید. برای همه سطوح، از مبتدی تا پیشرفته.', 'روزهای فرد', 'خانم زهرا قاسمی', 15, 850000
WHERE NOT EXISTS (SELECT 1 FROM "Class");

INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-aerobics', 'aerobics', 'ایروبیک', 'ایروبیک قلب و عروق را قوی می‌کند، کالری‌سوزی بالا و خلق‌وخو را شاداب می‌سازد؛ با حرکات ریتمیک گروهی، تناسب اندام را با انرژی و هیجان تجربه کنید.', 'روزهای زوج', 'خانم زهرا قاسمی', 20, 850000
WHERE (SELECT COUNT(*) FROM "Class") = 1;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-aerobics-combo', 'aerobics-combo', 'ترکیبی - ایروبیک', 'کلاس ترکیبی ایروبیک، حرکات هوازی را با تمرینات قدرتی و کششی ادغام می‌کند تا در یک جلسه کامل، چربی‌سوزی، فرم‌دهی و انعطاف همزمان اتفاق بیفتد.', 'روزهای زوج', 'خانم زهرا قاسمی', 15, 850000
WHERE (SELECT COUNT(*) FROM "Class") = 2;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-taekwondo', 'taekwondo', 'تکواندو', 'تکواندو، هنر رزمی المپیکی، سرعت، تمرکز و انضباط را در شما تقویت می‌کند؛ ضربات پا و تکنیک‌های اصولی زیر نظر مربی رسمی فدراسیون تمرین می‌شود.', 'روزهای زوج', 'خانم صادقی', 15, 950000
WHERE (SELECT COUNT(*) FROM "Class") = 3;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-crossfit', 'crossfit', 'کراس فیت', 'کراس فیت با WODهای متنوع و شدید، همه اجزای آمادگی جسمانی — قدرت، سرعت، استقامت و انعطاف — را همزمان توسعه می‌دهد.', 'روزهای زوج', 'خانم فرتوتی', 12, 1200000
WHERE (SELECT COUNT(*) FROM "Class") = 4;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-fitness-bodybuilding', 'fitness-bodybuilding', 'فیتنس بدنسازی', 'فیتنس بدنسازی با برنامه تمرینی هدفمند، فرم و تناسب اندام را ساخته و عضلات را تقویت می‌کند.', 'روزهای زوج', 'خانم حسینی', 12, 1100000
WHERE (SELECT COUNT(*) FROM "Class") = 5;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-trx', 'trx', 'TRX و CX', 'تمرین با بندهای تعلیقی TRX و CX با استفاده از وزن بدن، قدرت عملی، ثبات مرکزی و تعادل را تقویت می‌کند.', 'روزهای زوج', 'خانم مانوری', 12, 1100000
WHERE (SELECT COUNT(*) FROM "Class") = 6;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-gymnastics', 'gymnastics', 'ژیمناستیک', 'ژیمناستیک انعطاف‌پذیری، تعادل و قدرت عضلانی را در تمام سنین پرورش می‌دهد؛ برای کودکان و نوجوانان بهترین شروع ورزشی است.', 'روزهای زوج', 'خانم یوسفلوئی', 14, 900000
WHERE (SELECT COUNT(*) FROM "Class") = 7;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-karate', 'karate-kyokushin', 'کاراته کیوکوشین', 'کاراته کیوکوشین سبکی سخت‌کوش و پرفایده است؛ قدرت ضربه، استقامت ذهنی و انضباط اخلاقی را در کنار دفاع شخصی واقعی پرورش می‌دهد.', 'روزهای زوج', 'خانم عسکری', 15, 950000
WHERE (SELECT COUNT(*) FROM "Class") = 8;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-bunji', 'bunji-rhythm', 'بانجی ریتم', 'بانجی ریتم با استفاده از بندهای الاستیک، تمرینی سرگرم‌کننده و کم‌فشار بر مفاصل فراهم می‌کند.', 'روزهای فرد', 'خانم حسینی', 12, 1200000
WHERE (SELECT COUNT(*) FROM "Class") = 9;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-kungfu', 'kung-fu-kickboxing', 'کونگ فو / کیک بوکس', 'کونگ فو و کیک بوکس ترکیبی از هنرهای رزمی و تمرینات قدرتی است؛ دفاع شخصی را یاد بگیرید، سرعت واکنش و اعتمادبه‌نفس خود را چند برابر کنید.', 'روزهای فرد', 'خانم حاجی زاده', 15, 950000
WHERE (SELECT COUNT(*) FROM "Class") = 10;
INSERT INTO "Class" ("id", "slug", "title", "description", "dayType", "trainerName", "capacity", "price")
SELECT 'cls-body-rhythm', 'body-rhythm', 'بادی ریتم ترکیبی', 'بادی ریتم ترکیبی، ساعات طولانی شادی و تحرک است؛ دنس، زومبا، عربی، فارسی و ترکی را در یک جلسه جذاب با موزیک‌های پرانرژی ترکیب می‌کنیم.', 'پنجشنبه و جمعه', 'خانم محمدی', 20, 1000000
WHERE (SELECT COUNT(*) FROM "Class") = 11;

-- ---------- Link trainers to classes ----------
UPDATE "Class" SET "trainerId" = (SELECT "id" FROM "Trainer" WHERE "name" = "Class"."trainerName" LIMIT 1)
WHERE "trainerId" IS NULL AND EXISTS (SELECT 1 FROM "Trainer" WHERE "name" = "Class"."trainerName");

-- ---------- Seed weekly schedule slots (only if ScheduleSlot is empty) ----------
-- (id uses the sort order so re-runs are idempotent; seed guarded by NOT EXISTS below)
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-0', NULL, 'یوگا', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم زهرا قاسمی' LIMIT 1), 'خانم زهرا قاسمی', 6, 'جمعه', '۰۸:۰۰', '۰۹:۰۰', 0
WHERE NOT EXISTS (SELECT 1 FROM "ScheduleSlot");
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-1', NULL, 'ایروبیک', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم زهرا قاسمی' LIMIT 1), 'خانم زهرا قاسمی', 0, 'شنبه', '۰۸:۰۰', '۰۹:۰۰', 1
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 1;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-2', NULL, 'ایروبیک (سانس عصر)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم زهرا قاسمی' LIMIT 1), 'خانم زهرا قاسمی', 0, 'شنبه', '۱۸:۲۰', '۱۹:۲۰', 2
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 2;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-3', NULL, 'ترکیبی - ایروبیک', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم زهرا قاسمی' LIMIT 1), 'خانم زهرا قاسمی', 2, 'دوشنبه', '۰۹:۰۰', '۱۰:۰۰', 3
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 3;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-4', NULL, 'تکواندو (سانس صبح)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم صادقی' LIMIT 1), 'خانم صادقی', 0, 'شنبه', '۱۰:۱۰', '۱۱:۱۰', 4
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 4;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-5', NULL, 'تکواندو (سانس عصر)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم صادقی' LIMIT 1), 'خانم صادقی', 0, 'شنبه', '۱۶:۱۰', '۱۷:۱۰', 5
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 5;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-6', NULL, 'کراس فیت', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم فرتوتی' LIMIT 1), 'خانم فرتوتی', 2, 'دوشنبه', '۱۲:۱۵', '۱۳:۱۵', 6
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 6;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-7', NULL, 'کراس فیت (عصر)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم فرتوتی' LIMIT 1), 'خانم فرتوتی', 1, 'یکشنبه', '۱۹:۴۵', '۲۰:۵۰', 7
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 7;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-8', NULL, 'فیتنس بدنسازی', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم حسینی' LIMIT 1), 'خانم حسینی', 2, 'دوشنبه', '۱۳:۲۰', '۱۴:۲۵', 8
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 8;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-9', NULL, 'TRX و CX', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم مانوری' LIMIT 1), 'خانم مانوری', 2, 'دوشنبه', '۱۴:۳۰', '۱۶:۰۰', 9
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 9;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-10', NULL, 'TRX و CX (عصر)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم مانوری' LIMIT 1), 'خانم مانوری', 1, 'یکشنبه', '۱۷:۱۵', '۱۸:۳۰', 10
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 10;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-11', NULL, 'ژیمناستیک', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم یوسفلوئی' LIMIT 1), 'خانم یوسفلوئی', 2, 'دوشنبه', '۱۷:۱۵', '۱۸:۱۵', 11
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 11;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-12', NULL, 'ژیمناستیک (عصر)', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم شریفی' LIMIT 1), 'خانم شریفی', 1, 'یکشنبه', '۱۴:۰۰', '۱۵:۰۰', 12
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 12;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-13', NULL, 'ژیمناستیک (عصر ۲)', (SELECT "id" FROM "Trainer" WHERE "name" = 'آقای شریفی ۲' LIMIT 1), 'آقای شریفی ۲', 1, 'یکشنبه', '۱۵:۰۰', '۱۶:۰۰', 13
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 13;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-14', NULL, 'کاراته کیوکوشین', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم عسکری' LIMIT 1), 'خانم عسکری', 2, 'دوشنبه', '۱۹:۲۵', '۲۰:۵۰', 14
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 14;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-15', NULL, 'بانجی ریتم', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم حسینی' LIMIT 1), 'خانم حسینی', 1, 'یکشنبه', '۱۲:۳۰', '۱۳:۳۰', 15
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 15;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-16', NULL, 'کونگ فو / کیک بوکس', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم حاجی زاده' LIMIT 1), 'خانم حاجی زاده', 1, 'یکشنبه', '۱۸:۳۰', '۱۹:۴۵', 16
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 16;
INSERT INTO "ScheduleSlot" ("id", "classId", "classTitle", "trainerId", "trainerName", "dayOfWeek", "dayLabel", "startTime", "endTime", "sortOrder")
SELECT 'slot-17', NULL, 'بادی ریتم ترکیبی', (SELECT "id" FROM "Trainer" WHERE "name" = 'خانم محمدی' LIMIT 1), 'خانم محمدی', 4, 'پنجشنبه', '۱۰:۰۰', '۱۴:۰۰', 17
WHERE (SELECT COUNT(*) FROM "ScheduleSlot") = 17;

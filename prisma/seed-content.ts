// One-time seed: pushes the current static coaches, classes, and weekly
// timings into the local SQLite dev DB (and can be adapted for D1).
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:./prisma/dev.db" } as never);
const prisma = new PrismaClient({ adapter });

const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

const TRAINERS = [
  ["tr-zahra-ghasemi", "خانم زهرا قاسمی", "ایروبیک، یوگا و ترکیبی ایروبیک", "مربی کلاس‌های صبح و عصر ایروبیک و یوگا؛ متخصص تمرینات هوازی گروهی."],
  ["tr-sadeghi", "خانم صادقی", "تکواندو", "مربی رسمی فدراسیون تکواندو؛ مدرس سانس صبح و عصر رشته المپیکی تکواندو."],
  ["tr-fartooti", "خانم فرتوتی", "کراس فیت", "مربی کراس فیت با برنامه‌های WOD متنوع؛ متخصص قدرت، سرعت و استقامت."],
  ["tr-hosseini", "خانم حسینی", "فیتنس بدنسازی و بانجی ریتم", "مربی فیتنس و بدنسازی بانوان و مدرس بانجی ریتم با بندهای الاستیک."],
  ["tr-manouri", "خانم مانوری", "TRX و CX", "مربی تمرینات تعلیقی TRX و CX؛ متخصص قدرت مرکزی و ثبات بدن."],
  ["tr-youseflouei", "خانم یوسفلوئی", "ژیمناستیک", "مربی ژیمناستیک روزهای زوج؛ متخصص انعطاف‌پذیری، تعادل و حرکات آکروباتیک."],
  ["tr-sharifi", "خانم شریفی", "ژیمناستیک", "مربی ژیمناستیک سانس عصر روزهای فرد؛ علاقه‌مند به تربیت ورزشکاران نوجوان."],
  ["tr-sharifi2", "آقای شریفی ۲", "ژیمناستیک", "مربی ژیمناستیک؛ همکار تیم آموزشی باشگاه آوا در سانس‌های عصرگاهی."],
  ["tr-askari", "خانم عسکری", "کاراته کیوکوشین", "مربی کاراته سبک سخت‌کوش کیوکوشین؛ متخصص دفاع شخصی و استقامت ذهنی."],
  ["tr-hajizadeh", "خانم حاجی زاده", "کونگ فو و کیک بوکس", "مربی هنرهای رزمی؛ مدرس کونگ فو و کیک بوکس با تمرینات پد و دفاع شخصی."],
  ["tr-mohammadi", "خانم محمدی", "بادی ریتم ترکیبی", "مربی بادی ریتم ترکیبی (دنس، زومبا، عربی، فارسی، ترکی) روزهای پنجشنبه و جمعه."],
] as const;

const CLASSES = [
  ["cls-yoga", "yoga", "یوگا", "یوگا تعادل میان ذهن و بدن را برقرار می‌کند؛ با تمرینات تنفس، انعطاف‌پذیری و آرامش عمیق.", "روزهای فرد", "خانم زهرا قاسمی"],
  ["cls-aerobics", "aerobics", "ایروبیک", "ایروبیک قلب و عروق را قوی می‌کند، کالری‌سوزی بالا و خلق‌وخو را شاداب می‌سازد.", "روزهای زوج", "خانم زهرا قاسمی"],
  ["cls-aerobics-combo", "aerobics-combo", "ترکیبی - ایروبیک", "کلاس ترکیبی ایروبیک، حرکات هوازی را با تمرینات قدرتی و کششی ادغام می‌کند.", "روزهای زوج", "خانم زهرا قاسمی"],
  ["cls-taekwondo", "taekwondo", "تکواندو", "تکواندو، هنر رزمی المپیکی، سرعت، تمرکز و انضباط را در شما تقویت می‌کند.", "روزهای زوج", "خانم صادقی"],
  ["cls-crossfit", "crossfit", "کراس فیت", "کراس فیت با WODهای متنوع و شدید، همه اجزای آمادگی جسمانی را همزمان توسعه می‌دهد.", "روزهای زوج", "خانم فرتوتی"],
  ["cls-fitness-bodybuilding", "fitness-bodybuilding", "فیتنس بدنسازی", "فیتنس بدنسازی با برنامه تمرینی هدفمند، فرم و تناسب اندام را ساخته و عضلات را تقویت می‌کند.", "روزهای زوج", "خانم حسینی"],
  ["cls-trx", "trx", "TRX و CX", "تمرین با بندهای تعلیقی TRX و CX، قدرت عملی، ثبات مرکزی و تعادل را تقویت می‌کند.", "روزهای زوج", "خانم مانوری"],
  ["cls-gymnastics", "gymnastics", "ژیمناستیک", "ژیمناستیک انعطاف‌پذیری، تعادل و قدرت عضلانی را در تمام سنین پرورش می‌دهد.", "روزهای زوج", "خانم یوسفلوئی"],
  ["cls-karate", "karate-kyokushin", "کاراته کیوکوشین", "کاراته کیوکوشین سبکی سخت‌کوش و پرفایده است؛ قدرت ضربه و انضباط اخلاقی.", "روزهای زوج", "خانم عسکری"],
  ["cls-bunji", "bunji-rhythm", "بانجی ریتم", "بانجی ریتم با بندهای الاستیک، تمرینی سرگرم‌کننده و کم‌فشار بر مفاصل فراهم می‌کند.", "روزهای فرد", "خانم حسینی"],
  ["cls-kungfu", "kung-fu-kickboxing", "کونگ فو / کیک بوکس", "کونگ فو و کیک بوکس ترکیبی از هنرهای رزمی و تمرینات قدرتی است.", "روزهای فرد", "خانم حاجی زاده"],
  ["cls-body-rhythm", "body-rhythm", "بادی ریتم ترکیبی", "بادی ریتم ترکیبی، ساعات طولانی شادی و تحرک؛ دنس، زومبا، عربی، فارسی و ترکی.", "پنجشنبه و جمعه", "خانم محمدی"],
] as const;

const SLOTS: [string, number, string, string, string][] = [
  ["یوگا", 6, "۰۸:۰۰", "۰۹:۰۰", "خانم زهرا قاسمی"],
  ["ایروبیک", 0, "۰۸:۰۰", "۰۹:۰۰", "خانم زهرا قاسمی"],
  ["ایروبیک (سانس عصر)", 0, "۱۸:۲۰", "۱۹:۲۰", "خانم زهرا قاسمی"],
  ["ترکیبی - ایروبیک", 2, "۰۹:۰۰", "۱۰:۰۰", "خانم زهرا قاسمی"],
  ["تکواندو (سانس صبح)", 0, "۱۰:۱۰", "۱۱:۱۰", "خانم صادقی"],
  ["تکواندو (سانس عصر)", 0, "۱۶:۱۰", "۱۷:۱۰", "خانم صادقی"],
  ["کراس فیت", 2, "۱۲:۱۵", "۱۳:۱۵", "خانم فرتوتی"],
  ["کراس فیت (عصر)", 1, "۱۹:۴۵", "۲۰:۵۰", "خانم فرتوتی"],
  ["فیتنس بدنسازی", 2, "۱۳:۲۰", "۱۴:۲۵", "خانم حسینی"],
  ["TRX و CX", 2, "۱۴:۳۰", "۱۶:۰۰", "خانم مانوری"],
  ["TRX و CX (عصر)", 1, "۱۷:۱۵", "۱۸:۳۰", "خانم مانوری"],
  ["ژیمناستیک", 2, "۱۷:۱۵", "۱۸:۱۵", "خانم یوسفلوئی"],
  ["ژیمناستیک (عصر)", 1, "۱۴:۰۰", "۱۵:۰۰", "خانم شریفی"],
  ["ژیمناستیک (عصر ۲)", 1, "۱۵:۰۰", "۱۶:۰۰", "آقای شریفی ۲"],
  ["کاراته کیوکوشین", 2, "۱۹:۲۵", "۲۰:۵۰", "خانم عسکری"],
  ["بانجی ریتم", 1, "۱۲:۳۰", "۱۳:۳۰", "خانم حسینی"],
  ["کونگ فو / کیک بوکس", 1, "۱۸:۳۰", "۱۹:۴۵", "خانم حاجی زاده"],
  ["بادی ریتم ترکیبی", 4, "۱۰:۰۰", "۱۴:۰۰", "خانم محمدی"],
];

async function main() {
  if ((await prisma.trainer.count()) === 0) {
    const photo = (i: number) => `/images/trainers/trainer-${(i % 4) + 1}.svg`;
    await prisma.trainer.createMany({
      data: TRAINERS.map(([id, name, specialty, bio], i) => ({
        id, name, specialty, bio, photoUrl: photo(i),
      })),
    });
    console.log("Seeded trainers:", TRAINERS.length);
  }

  if ((await prisma.class.count()) === 0) {
    await prisma.class.createMany({
      data: CLASSES.map(([id, slug, title, description, dayType, trainerName]) => ({
        id, slug, title, description, dayType, trainerName, capacity: 15, price: 900000,
      })),
    });
    // Link trainer ids
    const trainers = await prisma.trainer.findMany();
    for (const [id, , , , trainerName] of CLASSES) {
      const t = trainers.find((x) => x.name === trainerName);
      if (t) {
        await prisma.class.update({ where: { id }, data: { trainerId: t.id } });
      }
    }
    console.log("Seeded classes:", CLASSES.length);
  }

  if ((await prisma.scheduleSlot.count()) === 0) {
    const trainers = await prisma.trainer.findMany();
    const classes = await prisma.class.findMany();
    await prisma.scheduleSlot.createMany({
      data: SLOTS.map(([title, dow, st, et, trainerName], i) => {
        const t = trainers.find((x) => x.name === trainerName);
        const c = classes.find((x) => title.startsWith(x.title));
        return {
          classTitle: title,
          trainerName,
          trainerId: t?.id ?? null,
          classId: c?.id ?? null,
          dayOfWeek: dow,
          dayLabel: DAYS[dow],
          startTime: st,
          endTime: et,
          sortOrder: i,
        };
      }),
    });
    console.log("Seeded schedule slots:", SLOTS.length);
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });




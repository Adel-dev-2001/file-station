import os from 'os';
import { createServer } from 'vite';

const rawScale = process.env.BENCH_BUDGET_SCALE;
const budgetScale = rawScale === undefined ? 1 : Number(rawScale);
if (!Number.isFinite(budgetScale) || budgetScale <= 0) {
  throw new Error(
    `BENCH_BUDGET_SCALE must be a positive number (received ${JSON.stringify(rawScale)})`,
  );
}

function repeatToLength(pattern, targetLength) {
  return pattern
    .repeat(Math.ceil(targetLength / pattern.length))
    .slice(0, targetLength);
}

function measureMedianMs(fn, runs = 3) {
  const times = [];
  for (let i = 0; i < runs; i += 1) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

function buildJson5Mb() {
  const entry =
    '{"id":12345678901234567890,"price":1.10,"sci":1e3,"neg":-0,"tag":"file-station","ok":true},';
  const count = Math.floor((5 * 1024 * 1024 - 2) / entry.length);
  return `[${entry.repeat(count - 1)}${entry.slice(0, -1)}]`;
}

const WORD_SAMPLES = [
  {
    name: 'English ASCII (1M)',
    locale: 'en',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'The quick brown fox jumps over the lazy dog. Dr. Smith checked 20 ms. Next!\n',
  },
  {
    name: 'English smart quotes & em dashes (1M)',
    locale: 'en',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      '\u201CThe quick brown fox\u201D\u2014he said\u2014jumps over the \u2018lazy\u2019 dog\u2026 Dr. Smith checked 20 ms. Next!\n',
  },
  {
    name: 'Russian (1M)',
    locale: 'ru',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'Быстрая коричневая лиса прыгает через ленивую собаку. Привет, мир! Как дела?\n',
  },
  {
    name: 'Arabic (1M)',
    locale: 'ar',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'محطة الملفات أداة مجانية تعمل محليا في المتصفح بدون رفع الملفات! كيف حالك اليوم؟\n',
  },
  {
    name: 'Arabic with tashkeel (1M)',
    locale: 'ar',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'مَحَطَّةُ المَلَفَّاتِ أَدَاةٌ مَجَّانِيَّةٌ تَعْمَلُ مَحَلِّيًّا فِي المُتَصَفِّحِ! كَيْفَ حَالُكَ اليَوْمَ؟\n',
  },
  {
    name: 'Persian with ZWNJ (1M)',
    locale: 'fa',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'می\u200Cروم و خانه\u200Cها را می\u200Cبینم؛ ابزارهای رایگان فایل\u200Cها به\u200Cصورت محلی در مرورگر کار می\u200Cکنند!\n',
  },
  {
    name: 'Urdu with ZWNJ (1M)',
    locale: 'ur',
    length: 1_000_000,
    budgetMs: 250,
    pattern:
      'یہ فائلیں براؤزر میں مقامی طور پر کام کرتی ہیں؛ کتابیں اور فہرستیں\u200Cدیکھیں اور محفوظ\u200Cرکھیں۔\n',
  },
  {
    name: 'Hebrew with points (1M)',
    locale: 'he',
    length: 1_000_000,
    budgetMs: 250,
    pattern: 'שָׁלוֹם עוֹלָם! תַּחֲנַת הַקְּבָצִים פּוֹעֶלֶת מְקוֹמִית בַּדַּפְדְּפָן. צה"ל וְג\' בּוֹדְקִים.\n',
  },
  {
    name: 'Hindi / Devanagari (1M)',
    locale: 'hi',
    length: 1_000_000,
    budgetMs: 600,
    pattern:
      'फ़ाइल स्टेशन एक निःशुल्क और निजी ब्राउज़र उपकरण है। आज का मौसम बहुत अच्छा है!\n',
  },
  {
    name: 'Korean Hangul + separators (1M)',
    locale: 'ko',
    length: 1_000_000,
    budgetMs: 600,
    pattern:
      '파일 스테이션은 브라우저에서 로컬로 실행됩니다. 갘.갘 갘:ー 한글 테스트입니다!\n',
  },
  {
    name: 'Japanese Kana + U+30FC (1M)',
    locale: 'ja',
    length: 1_000_000,
    budgetMs: 600,
    pattern:
      'ファイルステーションはブラウザ内でローカル動作します。スーパーツールで送信はありませんー！\n',
  },
  {
    name: 'Chinese (1M)',
    locale: 'zh',
    length: 1_000_000,
    budgetMs: 600,
    pattern:
      '文件站是一个在浏览器本地运行的隐私优先工具。无需上传任何文件到服务器！\n',
  },
  {
    name: 'Thai (1M)',
    locale: 'th',
    length: 1_000_000,
    budgetMs: 600,
    pattern:
      'ไฟล์สเตชันทำงานในเบราว์เซอร์ของคุณโดยตรง ไม่มีการอัปโหลดไฟล์ไปยังเซิร์ฟเวอร์!\n',
  },
  {
    name: 'Emoji-heavy (1M)',
    locale: 'en',
    length: 1_000_000,
    budgetMs: 600,
    pattern: 'Hi 👨‍👩‍👧‍👦! 🚀 File Station 👍🏽 works 🇺🇸 fast 1️⃣✨ Ready? Yes! 🎉\n',
  },
  {
    name: 'Arabic (5M)',
    locale: 'ar',
    length: 5_000_000,
    budgetMs: 1500,
    pattern:
      'محطة الملفات أداة مجانية تعمل محليا في المتصفح بدون رفع الملفات! كيف حالك اليوم؟\n',
  },
  {
    name: 'Arabic with tashkeel (5M)',
    locale: 'ar',
    length: 5_000_000,
    budgetMs: 1500,
    pattern:
      'مَحَطَّةُ المَلَفَّاتِ أَدَاةٌ مَجَّانِيَّةٌ تَعْمَلُ مَحَلِّيًّا فِي المُتَصَفِّحِ! كَيْفَ حَالُكَ اليَوْمَ؟\n',
  },
];

const server = await createServer({
  logLevel: 'silent',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true },
});

try {
  const { countTextStats } = await server.ssrLoadModule(
    '/src/lib/wordCount.ts',
  );
  const { formatJsonLossless } = await server.ssrLoadModule(
    '/src/lib/jsonFormat.ts',
  );

  // Warm up V8 JIT and Intl.Segmenter caches before measuring.
  countTextStats(
    'Warmup. مرحباً مَحَطَّةُ می\u200Cروم שָׁלוֹם Привет! फ़ाइल 갘.갘 スーパー 中文 ไทย 🚀',
    'en',
  );
  formatJsonLossless('{"a":1,"b":[2,3]}');

  const cpuModel = os.cpus()[0]?.model ?? 'unknown CPU';
  console.log(
    `Text Tool Benchmarks (Node ${process.version}, ICU ${process.versions.icu}, Unicode ${process.versions.unicode}, median of 3 runs)`,
  );
  console.log(`CPU: ${cpuModel} (${os.cpus().length} logical cores)`);
  if (budgetScale !== 1) {
    console.log(`Budget scale: ${budgetScale}x (via BENCH_BUDGET_SCALE)`);
  }
  console.log('');

  let failed = false;
  for (const sample of WORD_SAMPLES) {
    const input = repeatToLength(sample.pattern, sample.length);
    let stats;
    const medianMs = measureMedianMs(() => {
      stats = countTextStats(input, sample.locale);
    });
    const scaledBudgetMs = Math.round(sample.budgetMs * budgetScale);
    const ok = medianMs < scaledBudgetMs;
    if (!ok) failed = true;
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  ${sample.name.padEnd(40)} ${medianMs.toFixed(1).padStart(7)} ms  (budget < ${scaledBudgetMs} ms)  words=${stats.words} chars=${stats.chars}`,
    );
  }

  const json5m = buildJson5Mb();
  const formatMs = measureMedianMs(() => formatJsonLossless(json5m));
  const minifyMs = measureMedianMs(() =>
    formatJsonLossless(json5m, { minify: true }),
  );
  const jsonBudgetMs = Math.round(500 * budgetScale);
  const jsonOk = formatMs < jsonBudgetMs;
  if (!jsonOk) failed = true;
  console.log(
    `${jsonOk ? 'PASS' : 'FAIL'}  ${`JSON format (${json5m.length.toLocaleString('en')} B)`.padEnd(40)} ${formatMs.toFixed(1).padStart(7)} ms  (budget < ${jsonBudgetMs} ms)`,
  );
  console.log(
    `INFO  ${`JSON minify (${json5m.length.toLocaleString('en')} B)`.padEnd(40)} ${minifyMs.toFixed(1).padStart(7)} ms`,
  );

  if (failed) {
    process.exitCode = 1;
  }
} finally {
  await server.close();
}

# Skill Deck

A side panel for Claude Code that lists every skill you have installed, tags
each one with what it does best, lets you turn skills on or off for the
current chat, and shows a compatibility bar that falls when plugins that clash
are switched on together.

[Türkçe aşağıda](#türkçe)

## What it does

- **Catalog.** On first load it finds every skill: installed plugins, your
  personal skills (`~/.claude/skills`), the project's skills
  (`.claude/skills`) and the built-in ones the skill listing names. Skills are
  grouped by plugin, with a search box.
- **Tags.** A cheap model (Claude Haiku 5.5) reads each skill's own
  `SKILL.md` and writes a 2–4 word label and one sentence, in Turkish and
  English. Switch the language with the TR/EN selector.
- **Web research, once per plugin.** A Haiku subagent searches the web for
  what each plugin is best at. It runs once per plugin, never once per skill.
  It is the plugin's own agent (`agents/web-researcher.md`) with only
  WebSearch and WebFetch; a hook refuses any other tool it tries.
- **Video examples.** For skills that make videos, the panel shows a small
  strip of 4 frames. It first looks for a YouTube video made with that exact
  skill. If none turns up and the skill is free to run, the skill's details
  show *Make a sample video*: only after you press it and confirm does a
  Sonnet subagent run that skill on this computer to make a short sample.
  Nothing is made automatically. Frames and the video are read only from that
  skill's own folder. Paid skills (ones that spend API credits) only ever get
  an example found online.
- **On/off per chat.** Tick or untick the box beside a skill, or the box on a
  plugin's row for all of it (`☑` on, `☐` off, `▣` some on). A skill that is off is left out of the skill listing the model reads,
  and any call to it is refused. This lasts for the current chat only, and a
  new chat starts with everything on.
- **Auto mode (on by default).** On each prompt Haiku checks whether the task
  changed. On a new task it reads every skill's strengths, shortlists up to 15
  candidates rated "high" (squarely fits) or "medium" (only related), and turns
  on the high ones. There is no cap. A second step that rereads the candidates'
  full descriptions was measured (`/skill-deck eval ab`) and left off: it was
  slower and threw away right picks. Always-on skills (`★`, such as ultimate-coder)
  stay on unless they clash with a picked skill; then Haiku keeps the one that
  fits better. A skill you tick by hand is locked and auto mode leaves it alone;
  *Reset manual choices* unlocks them. The band's *Oto/Elle* button switches
  auto mode off and on. A new task waits 2–4 s for the pick.
- **Context meter.** The band shows roughly how many tokens the skill listing
  costs with the skills that are on, and the share saved by the ones off
  (`~3.1k tokens · 78% saved`); each plugin's row shows its own share. It counts
  the listing the model reads on every turn, not a skill's own file, which is
  read only when the skill is called. About four characters a token.
- **Skill sets.** Named groups switched on with one click. After the first
  scan Haiku suggests 4–6 (for example *Game development*, *Video*). Save
  your own from the skills that are on with *Save the ones on as a set*;
  delete any with `✕`. Pressing a set turns on its skills and the always-on
  ones, turns the rest off and switches to manual so auto mode does not undo
  it. Sets are kept for every chat.
- **Measuring auto mode.** `/skill-deck eval` runs a fixed set of 42 tasks
  (`hooks/gold.ts`) through the same pick code auto mode uses, without changing
  any skill, and 12 follow-up/new-task pairs through the task-change check. It
  reports the hit rate (a task's right skill was turned on), recall, how many
  skills were picked, the time per pick and the tokens spent, and writes all
  of it to `~/.claude/skill-deck/eval-<date>.json`. It runs two sets: the tuning set
  (`hooks/gold.ts`, 42 tasks written by hand while building the picker) and a
  held-out set (`hooks/holdout.ts`, 100 tasks and 30 pairs written by a separate
  model from the skills' own descriptions; no change is tuned against it), plus
  a second held-out set (`hooks/fresh.ts`, 100 tasks and 30 pairs) written the
  same way after the first one's misses had been read. The toast shows the
  second held-out set's numbers, then the first's, including precision: the share of picked
  skills that were right or acceptable. Ids not installed are skipped.
  `/skill-deck eval ab` runs the second held-out set through the picker with
  Haiku, Sonnet and Opus, each twice (the repeat shows how far the numbers move
  by chance), and writes `~/.claude/skill-deck/eval-ab-<date>.json`.
- **Picker model.** The panel's *Picker model* list sets which model shortlists
  skills: Haiku 5.5 (default), Sonnet 5.5 or Opus 5.5. Under each one the panel
  shows its cost as a multiple of Haiku (from list prices and the measured
  token mix; mostly the cached catalog read back) and, once `/skill-deck eval ab`
  has run, its measured gain over Haiku in points, with "within noise" when the
  gain is no bigger than the gap between a model's own two runs.
- **Learning from use.** For each skill the deck counts how often auto mode
  turned it on, how often Claude called it, and how often you turned it off
  right after a pick (shown under the skill's description). A skill picked at
  least 5 times, never called and turned off at least twice is marked "rarely
  useful here" in the catalog; the picker then turns it on only when the task
  names its subject outright. *Reset use data* clears the counts.
- **Look-alike notes.** Once per skill list, Claude Sonnet 5.5 reads the whole
  catalog (in slices of 120 skills per call), finds skills a picker could confuse (a security scan and a security
  review, two brainstorming skills) and writes for each one line on when to
  choose it over the others. The notes can ride in the cached catalog, so a pick
  costs no extra call. Measured on 2026-12-01 they moved precision by about one
  point and hit and recall by half a point the other way, all within chance, so
  they are off: the scan does not write them and auto mode does not use them
  (`NOTES_DEFAULT` in `hooks/register.tsx` turns both back on).
- **Compatibility bar.** Claude Sonnet 5.5 (low effort) judges which plugins
  clash, for example two "always do this first" process skills that contradict
  each other. The bar starts at 100 and drops by each clash whose two plugins
  both have a skill on, and the worst clashes are listed under it.
- **New plugins.** When a plugin is installed, the panel notices the new
  skills and scans only those. *Scan new* does the same on demand.

## Cost

Everything runs on your Claude Code session's own credentials. These are
estimates, not bills:

| Step | Model | Rough cost |
| --- | --- | --- |
| Tagging ~750 skills | Haiku 5.5 | ~$0.20 |
| Second language | Haiku 5.5 | ~$0.03 |
| Web research, ~40 plugins | Haiku 5.5 subagent | ~$0.50–1.00 |
| Compatibility | Sonnet 5.5, low effort | a few cents |
| Auto pick, per new task | Haiku 5.5, catalog (~48k tokens for 825 skills) cached | measure with `/skill-deck eval` |
| Same-task check, per prompt | Haiku 5.5 | well under a cent |
| Set suggestions, once | Haiku 5.5 | ~$0.01 |
| A sample video, only when you ask for one | Sonnet 5.5 subagent | ~$0.50–2 each |

On a subscription these come out of your usage limits instead of dollars.
Results are kept across sessions, so a skill is only tagged again when its
`SKILL.md` changes.

## Install

```
/plugin marketplace add yildirimdoruk467-dev/Skill-Deck
/plugin install skill-deck@skill-deck
```

The deck sits above the prompt as one row (*Skills ▾* opens it). `/skill-deck`
opens it, `/skill-deck hide` folds it, `/skill-deck panel` shows it in a side
pane instead.

## Requirements

- Claude Code 2.1.330 or later (hooks module API), Claude Code Desktop for
  the frame strips. The terminal shows everything except the frames.
- `curl` on the PATH, used to fetch YouTube's still frames.

## Where data goes

- Tags, research notes, compatibility results and frames are stored in the
  plugin's own store, on this computer.
- Fetched frames and sample videos are written under `~/.claude/skill-deck/`.
- The web research subagent can only search and read public pages. Its
  reply is checked: links must be https, video links must be YouTube links
  and are rebuilt from the video id, and only the skills it was asked about
  can get a video.
- A sample video runs a third-party skill with full tools on this computer.
  Make one only for a skill you trust.

## Development

```
claude plugin validate .
claude plugin test .
```

## License

MIT. See [LICENSE](LICENSE).

---

## Türkçe

Claude Code için bir yan panel. Kurulu bütün skill'leri listeler ve her
birine en iyi yaptığı işi anlatan küçük bir etiket koyar. Skill'leri bu sohbet
için açıp kapatmanı sağlar. Altta bir uyumluluk barı vardır: birbiriyle
çakışan eklentiler aynı anda açıkken bar düşer.

- **Katalog:** İlk açılışta bütün skill'leri bulur ve eklentiye göre gruplar.
  Üstte bir arama kutusu vardır.
- **Etiket:** Ucuz model (Haiku 5.5) her skill'in kendi dosyasını okur, 2–4
  kelimelik bir etiket ve tek cümlelik bir açıklama yazar. İkisi de hem
  Türkçe hem İngilizce üretilir; dil TR/EN seçiciyle değişir.
- **İnternet araştırması:** Her eklenti için bir kez yapılır, skill başına
  yapılmaz. Eklentinin kendi ajanıyla (`agents/web-researcher.md`) yapılır;
  bu ajan yalnızca WebSearch ve WebFetch kullanabilir, başka bir aracı
  denerse kanca reddeder.
- **Video örneği:** Video üreten skill'lerde 4 karelik küçük bir şerit
  gösterilir. Önce o skill ile yapılmış bir YouTube videosu aranır.
  Bulunamazsa ve skill ücretsizse, skill ayrıntılarında *Örnek video yap*
  düğmesi çıkar. Ancak düğmeye basıp onaylarsan bir alt sohbet (Sonnet) o
  skill'i bu bilgisayarda çalıştırıp kısa bir örnek yapar; kendiliğinden hiçbir
  şey yapılmaz. Kareler ve video yalnızca o skill'in kendi klasöründen okunur.
  Sadece güvendiğin skill için onayla. Ücretli skill'ler için sadece
  internette bulunan örnek gösterilir.
- **Aç/kapat:** Skill'in yanındaki kutuyu işaretle ya da kaldır; eklenti
  satırındaki kutu hepsini birden açar/kapatır (`☑` açık, `☐` kapalı, `▣` bir kısmı açık). Kapalı skill modelin
  listesinden çıkarılır ve çağrılamaz. Bu ayar sadece o sohbet için geçerlidir.
- **Otomatik mod (varsayılan açık):** Her mesajda Haiku görevin değişip
  değişmediğine bakar. Yeni görevde her skill'in güçlü yanlarını okur, en fazla
  15 aday çıkarıp her birini "yüksek" (tam uyuyor) ya da "orta" (yalnızca
  ilgili) diye işaretler ve yüksekleri açar. Sınır yoktur. Adayların tam
  açıklamalarını yeniden okuyan ikinci bir adım ölçüldü (`/skill-deck eval ab`)
  ve kapalı bırakıldı: daha yavaştı ve doğru seçimleri atıyordu. Hep açık skill'ler (`★`, örneğin
  ultimate-coder) seçilen bir skill'le çakışmadıkça açık kalır; çakışırsa Haiku
  göreve daha uygun olanı bırakır. Elle işaretlediğin skill kilitlenir ve
  otomatik mod ona dokunmaz; *Elle seçimleri sıfırla* kilidi açar. Banttaki
  *Oto/Elle* düğmesi otomatik modu açıp kapatır. Yeni görevde seçim 2–4 saniye sürer.
- **Bağlam ölçer:** Bant, açık skill'lerin listede yaklaşık kaç token
  tuttuğunu ve kapalı olanlar sayesinde ne kadar tasarruf edildiğini gösterir
  (`~3,1k token · %78 tasarruf`); her eklenti satırında kendi payı yazar.
  Sayılan, modelin her mesajda okuduğu listedir; skill'in kendi dosyası sadece
  çağrılınca okunur. Yaklaşık dört karakter bir token sayılır.
- **Skill setleri:** Tek tıkla açılan adlandırılmış gruplar. İlk taramadan
  sonra Haiku 4–6 set önerir (örneğin *Oyun geliştirme*, *Video*). Açık
  skill'lerden kendi setini *Açık olanları set olarak kaydet* ile kaydedersin,
  `✕` ile silersin. Bir sete basınca setteki skill'ler ve hep açık olanlar
  açılır, gerisi kapanır ve Elle moda geçilir; böylece otomatik mod seçimini
  bozmaz. Setler her sohbette geçerlidir.
- **Otomatik modu ölçme:** `/skill-deck eval`, sabit 42 görevi
  (`hooks/gold.ts`) otomatik modun kullandığı seçim koduyla dener; hiçbir
  skill'i değiştirmez. Ayrıca 12 "devam mı, yeni görev mi" çiftiyle görev
  değişimi kontrolünü dener. İsabet oranını, kapsamayı, seçilen skill sayısını,
  seçim süresini ve harcanan tokeni gösterir; hepsini
  `~/.claude/skill-deck/eval-<tarih>.json` dosyasına yazar. İki set çalışır: seçiciyi
  geliştirirken elle yazılan 42 görev ve ayrı bir modelin yazdığı, hiçbir
  düzeltmenin ona bakılarak yapılmadığı 100 görevlik "sınav" seti, bir de ilk
  sınavın hataları okunduktan sonra aynı yolla yazılan ikinci sınav seti
  (`hooks/fresh.ts`). Bildirim önce yeni sınavın, sonra eskisinin sonucunu
  gösterir; buna gereksiz açılanları ölçen kesinlik de dahil.
  `/skill-deck eval ab` ikinci sınav setini Haiku, Sonnet ve Opus ile, her
  birini iki kez çalıştırır (tekrar, sayıların şans eseri ne kadar oynadığını
  gösterir). Sonucu `~/.claude/skill-deck/eval-ab-<tarih>.json` dosyasına yazar.
- **Seçici model:** Paneldeki *Seçici model* listesi skill'leri hangi modelin
  seçeceğini belirler: Haiku 5.5 (varsayılan), Sonnet 5.5 ya da Opus 5.5. Her
  birinin altında Haiku'ya göre maliyet katı (liste fiyatları ve ölçülen token
  karışımıyla) ve `/skill-deck eval ab` çalıştıktan sonra Haiku'ya göre ölçülen
  artı puan olarak yazar. Artı, modelin kendi iki koşusu arasındaki farktan
  büyük değilse "şans payı içinde" der.
- **Kullanımdan öğrenme:** Her skill için oto modun kaç kez açtığı, Claude'un
  kaç kez çağırdığı ve seçimden sonra senin kaç kez kapattığın sayılır (skill
  açıklamasının altında görünür). En az 5 kez seçilip hiç çağrılmayan ve en az
  2 kez kapatılan skill katalogda "nadiren işe yarıyor" diye işaretlenir; seçici
  onu artık ancak görev konusunu açıkça söylerse açar. *Kullanım verisini
  sıfırla* sayıları siler.
- **Benzer-skill notları:** Skill listesi her değiştiğinde bir kez Sonnet 5.5
  tüm kataloğu okur, seçicinin karıştırabileceği skill'leri bulur (güvenlik
  taraması / güvenlik incelemesi, iki beyin fırtınası skill'i) ve her biri için
  "bunu şu işte seç, komşu iş için şunu" diyen tek satır yazar. Notlar önbellekli
  katalogda durur; seçim başına ek çağrı yoktur. 2026-12-01 ölçümünde kesinliği
  yaklaşık 1 puan artırıp isabet ve kapsamayı yarım puan düşürdü; hepsi şans payı
  içinde. Bu yüzden kapalıdır: tarama yazmaz, oto mod kullanmaz
  (`hooks/register.tsx` içindeki `NOTES_DEFAULT` ikisini birden açar).
- **Uyumluluk barı:** Sonnet 5.5 (düşük düşünme) hangi eklentilerin
  çakıştığını ölçer. Açık eklentiler arasındaki her çakışma barı düşürür.
- **Yeni eklenti:** Yeni bir eklenti kurulunca sadece yeni gelen skill'ler
  taranır. *Yenileri tara* düğmesi aynı işi elle yapar.

Kurulum için yukarıdaki iki komutu çalıştır. Deck, mesaj kutusunun üstünde tek
satır olarak durur; *Skill'ler ▾* ile açılır. `/skill-deck panel` yan panelde açar.

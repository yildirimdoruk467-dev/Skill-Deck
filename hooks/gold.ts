// The test set `/skill-deck eval` measures auto mode with. Each task names
// the skills a careful person would want on for it (`gold`); a pick is good
// when it turns those on. Ids missing from the inventory are skipped, so the
// set still runs where fewer plugins are installed.

export type GoldTask = { text: string; gold: string[]; ok?: string[] }
export type GoldSameTask = { task: string; message: string; same: boolean }

export const GOLD_TASKS: readonly GoldTask[] = [
  { text: "Unreal Engine'de zombiye AI Perception ile görme ve duyma ekle", gold: ['disciplines:game-ai', 'disciplines:ai-behavior-trees-utility-ai'] },
  { text: "Blender'da düşük poligonlu bir sandalye modelle ve Unreal'a aktar", gold: ['blender-skills:lowpoly-style', 'blender-skills:prop-artist', 'blender-skills:unreal-export'] },
  { text: 'Instagram için haftalık içerik planı yap', gold: ['instagram-agent:ig-plan'] },
  { text: 'YouTube videom için başlık ve küçük resim öner', gold: ['youtube-agent:yt-package', 'higgsfield:higgsfield-youtube-thumbnail'] },
  { text: 'Bu metni Türkçe seslendirip mp3 dosyası yap', gold: ['elevenlabs-text-to-speech'] },
  { text: 'Write a Word report from these meeting notes', gold: ['anthropic-skills:docx', 'example-skills:docx'] },
  { text: "Excel'de aylık bütçe tablosu oluştur, formüllerle", gold: ['anthropic-skills:xlsx', 'example-skills:xlsx'] },
  { text: 'Ürün lansmanı için 10 slaytlık bir sunum hazırla', gold: ['anthropic-skills:pptx', 'example-skills:pptx', 'ui-ux-pro-max:slides'] },
  { text: 'Django projesine Celery ile arka plan görevi ekle', gold: ['ecc:django-celery'] },
  { text: 'PostgreSQL sorgum çok yavaş, hangi indeksi eklemeliyim?', gold: ['ecc:postgres-patterns'] },
  { text: 'React bileşenim gereksiz yere tekrar render oluyor, hızlandır', gold: ['ecc:react-performance'] },
  { text: 'Rust projem derlenmiyor, borrow checker hatası veriyor', gold: ['ecc:rust-build'] },
  { text: 'Playwright ile giriş akışı için uçtan uca test yaz', gold: ['ecc:e2e-testing'] },
  { text: 'Uygulamam için Dockerfile yaz ve Kubernetes manifesti hazırla', gold: ['ecc:docker-patterns', 'ecc:kubernetes-patterns'] },
  { text: 'Three.js sahneme gölge düşüren bir ışık ekle', gold: ['threejs-lighting'] },
  { text: 'Bu web sitesini tara ve bütün ürün sayfalarını indir', gold: ['firecrawl:firecrawl-crawl', 'firecrawl:firecrawl-scrape'] },
  { text: 'Açılış sayfam için dönüşümü artıracak metin yaz', gold: ['marketing-skills:copywriting', 'marketing-skills:cro'] },
  { text: 'Sitemin SEO denetimini yap', gold: ['marketing-skills:seo-audit'] },
  { text: 'B2B müşteriler için soğuk e-posta dizisi yaz', gold: ['marketing-skills:cold-email'] },
  { text: 'Canva tasarımımı Instagram ve TikTok boyutlarına uyarla', gold: ['canva:resize-for-social-media', 'canva:canva-resize-for-social-media'] },
  { text: 'Oyunuma kaydet/yükle sistemi ekle', gold: ['disciplines:save-systems'] },
  { text: 'Platform oyunumda zıplama hissi kötü, daha tatmin edici yap', gold: ['disciplines:game-feel', 'genres:platformer'] },
  { text: 'Oyun için dalgalanan bir su yüzeyi shaderı yaz', gold: ['disciplines:shader-programming'] },
  { text: 'Bu exe dosyasını tersine mühendislikle incele', gold: ['reverse-engineer-anything'] },
  { text: 'Kod tabanımın bilgi grafiğini çıkar', gold: ['graphify'] },
  { text: 'Claude API ile prompt caching kullanan bir sohbet botu yaz', gold: ['claude-api', 'example-skills:claude-api'] },
  { text: "GitHub issue'larını okuyan bir MCP sunucusu yaz", gold: ['example-skills:mcp-builder'] },
  { text: "Kendi Claude skill'imi yazmak istiyorum", gold: ['anthropic-skills:skill-creator', 'example-skills:skill-creator', 'superpowers:writing-skills'] },
  { text: "Bu PR'ı güvenlik açısından incele", gold: ['security-review', 'ecc:security-review'] },
  { text: 'Projede Semgrep taraması çalıştır', gold: ['static-analysis:semgrep', 'static-analysis:semgrep-scan'] },
  { text: 'npm bağımlılıklarımda tedarik zinciri riski var mı?', gold: ['supply-chain-risk-auditor:supply-chain-risk-auditor'] },
  { text: "Bu PDF'teki tabloları çıkar", gold: ['anthropic-skills:pdf', 'example-skills:pdf'] },
  { text: "Blender'da karaktere iskelet kur ve yürüme animasyonu yap", gold: ['blender-skills:rigging', 'blender-skills:animation'] },
  { text: 'PSX tarzı bir korku oyunu atmosferi kur', gold: ['blender-skills:psx-horror-style'] },
  { text: 'Gerilimli bir arka plan müziği üret', gold: ['elevenlabs-music'] },
  { text: 'Şu YouTube videosunun transkriptini al', gold: ['youtube-transcript'] },
  { text: 'HTML ile 15 saniyelik kısa bir reklam videosu üret', gold: ['hyperframes:hyperframes'] },
  { text: 'Hacmi bugün aniden artan hisseleri bul', gold: ['day-trader-skill:trader-scanner'] },
  { text: 'Claude Code durum satırını (HUD) ayarla', gold: ['claude-hud:configure'] },
  { text: 'Claude Code ayarlarına Bash izin kuralı ekle', gold: ['update-config', 'fewer-permission-prompts'] },
  { text: 'Uygulamamın arayüzünü modern ve özgün bir tasarıma çevir', gold: ['example-skills:frontend-design', 'impeccable:impeccable', 'ui-ux-pro-max:design'] },
  { text: 'Geçen hafta bu projede ne yapmıştık, hatırla', gold: ['mempalace:mempalace-recall'] },
]

export const GOLD_SAME: readonly GoldSameTask[] = [
  { task: 'Model a low-poly chair in Blender', message: 'bacakları biraz incelt', same: true },
  { task: 'Model a low-poly chair in Blender', message: 'şimdi bir Instagram gönderisi yaz', same: false },
  { task: 'Add a Celery background task to a Django project', message: 'testini de yaz', same: true },
  { task: 'Add AI perception to a zombie in Unreal Engine', message: 'kan izini takip etmesini de ekle', same: true },
  { task: 'Add AI perception to a zombie in Unreal Engine', message: 'bana YouTube videosu için başlık öner', same: false },
  { task: 'Run an SEO audit of the website', message: 'evet devam et', same: true },
  { task: 'Speed up a React component that re-renders too often', message: 'uygulama için Dockerfile yaz', same: false },
  { task: 'Build a 10-slide product launch deck', message: 'renkleri koyu tema yap', same: true },
  { task: 'Find stocks with a sudden volume spike', message: 'Three.js ile dönen bir küp sahnesi kur', same: false },
  { task: 'Generate tense background music', message: 'biraz daha hızlı tempolu olsun', same: true },
  { task: 'Extract tables from a PDF', message: 'bu hata ne demek: TypeError undefined is not a function', same: false },
  { task: 'Write a cold email sequence for B2B', message: 'ikinci e-postayı kısalt', same: true },
]

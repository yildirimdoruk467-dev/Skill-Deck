// Held-out test set, written 2026-11-30 by a separate model that saw
// only the skills' own descriptions, never Skill Deck's code or tags. No change
// to the picker is tuned against it: it measures, gold.ts is for tuning.
import type { GoldSameTask, GoldTask } from './gold'

export const HOLDOUT_TASKS: readonly GoldTask[] = [
  {
    "text": "Blender'da düşük poligonlu bir sandık modeli yapıp Unity'ye FBX olarak aktarmak istiyorum",
    "gold": [
      "blender-skills:unity-export",
      "blender-skills:prop-artist"
    ],
    "ok": [
      "blender-skills:export-pipeline",
      "blender-skills:lowpoly-style",
      "blender-skills:blender-modeler"
    ]
  },
  {
    "text": "need to rig this character in blender, IK legs and a control rig",
    "gold": [
      "blender-skills:rigging"
    ],
    "ok": [
      "blender-skills:character-artist",
      "blender-skills:animation"
    ]
  },
  {
    "text": "Unreal projemde zombi AI'ı yapıyorum, oyuncuyu görünce kovalasın, kaybedince son görülen yere gitsin",
    "gold": [
      "disciplines:game-ai",
      "disciplines:ai-behavior-trees-utility-ai"
    ],
    "ok": [
      "genres:survival-crafting",
      "genres:fps-shooter"
    ]
  },
  {
    "text": "my platformer jump feels floaty, add coyote time and jump buffering",
    "gold": [
      "genres:platformer",
      "disciplines:game-feel"
    ],
    "ok": [
      "disciplines:physics-tuning",
      "disciplines:input-systems"
    ]
  },
  {
    "text": "oyunumda kaydet/yükle sistemi lazım, oyuncunun envanteri ve konumu kaydolsun",
    "gold": [
      "disciplines:save-systems"
    ],
    "ok": []
  },
  {
    "text": "Three.js sahnemde model çok karanlık görünüyor, ışıkları düzeltir misin",
    "gold": [
      "threejs-lighting"
    ],
    "ok": [
      "threejs-materials",
      "threejs-fundamentals"
    ]
  },
  {
    "text": "glb dosyam 40MB, web için küçült",
    "gold": [
      "threejs-asset-pipeline"
    ],
    "ok": [
      "blender-skills:asset-optimization",
      "threejs-loaders"
    ]
  },
  {
    "text": "Write a custom GLSL shader for water ripples in three.js",
    "gold": [
      "threejs-shaders"
    ],
    "ok": [
      "disciplines:shader-programming"
    ]
  },
  {
    "text": "react three fiber ile döndürülebilir bir ürün görüntüleyici yap",
    "gold": [
      "threejs-react-three-fiber"
    ],
    "ok": [
      "threejs-interaction",
      "threejs-loaders"
    ]
  },
  {
    "text": "Make a tower defense game where enemies follow a path and I place turrets",
    "gold": [
      "genres:tower-defense"
    ],
    "ok": [
      "disciplines:game-ai",
      "router:router"
    ]
  },
  {
    "text": "kart oyunu yapmak istiyorum, deste karıştırma, el ve atık yığını mantığı lazım",
    "gold": [
      "genres:card-game"
    ],
    "ok": []
  },
  {
    "text": "Build me a visual novel with branching choices and 3 endings",
    "gold": [
      "genres:visual-novel"
    ],
    "ok": [
      "disciplines:dialogue-systems"
    ]
  },
  {
    "text": "roguelike için rastgele zindan üretimi yazalım, seed ile tekrarlanabilir olsun",
    "gold": [
      "genres:roguelike",
      "disciplines:procedural-gen"
    ],
    "ok": []
  },
  {
    "text": "oyun için ses sistemi kuruyorum, müzik ve efektler ayrı mixer kanalında olsun",
    "gold": [
      "disciplines:audio-design"
    ],
    "ok": []
  },
  {
    "text": "Elevenlabs ile bu metni Türkçe seslendir",
    "gold": [
      "elevenlabs-text-to-speech"
    ],
    "ok": []
  },
  {
    "text": "Transcribe this meeting recording into text with speaker labels",
    "gold": [
      "elevenlabs-speech-to-text"
    ],
    "ok": []
  },
  {
    "text": "videodaki arka plan gürültüsünü temizle, sadece konuşma kalsın",
    "gold": [
      "elevenlabs-voice-isolator"
    ],
    "ok": []
  },
  {
    "text": "Dub my English video into Spanish and German",
    "gold": [
      "elevenlabs-dubbing"
    ],
    "ok": []
  },
  {
    "text": "need 5 sound effects: door creak, footsteps on gravel, rain",
    "gold": [
      "elevenlabs-sound-effects"
    ],
    "ok": [
      "disciplines:audio-design"
    ]
  },
  {
    "text": "rapor için bir Word belgesi oluştur, başlıklar ve içindekiler tablosu olsun",
    "gold": [
      "anthropic-skills:docx",
      "example-skills:docx"
    ],
    "ok": []
  },
  {
    "text": "bu PDF'teki tabloları çıkarıp bana ver",
    "gold": [
      "anthropic-skills:pdf",
      "example-skills:pdf"
    ],
    "ok": [
      "firecrawl:firecrawl-parse"
    ]
  },
  {
    "text": "Excel dosyasındaki satışları aylık özetle ve grafik ekle",
    "gold": [
      "anthropic-skills:xlsx",
      "example-skills:xlsx"
    ],
    "ok": [
      "dataviz"
    ]
  },
  {
    "text": "make a 10 slide pptx pitch deck for my startup",
    "gold": [
      "anthropic-skills:pptx",
      "example-skills:pptx"
    ],
    "ok": [
      "ecc:investor-materials"
    ]
  },
  {
    "text": "animasyonlu bir HTML sunum hazırla, tek dosya olsun",
    "gold": [
      "ecc:frontend-slides"
    ],
    "ok": [
      "ui-ux-pro-max:slides"
    ]
  },
  {
    "text": "Next.js uygulamamın ilk yüklenmesi çok yavaş, bundle çok büyük",
    "gold": [
      "ecc:react-performance",
      "ecc:nextjs-turbopack"
    ],
    "ok": [
      "ecc:benchmark-optimization-loop"
    ]
  },
  {
    "text": "convert this design screenshot into a Vue component",
    "gold": [
      "ecc:ui-to-vue"
    ],
    "ok": [
      "ecc:vue-patterns"
    ]
  },
  {
    "text": "Vue 3 composable'ım reaktiviteyi kaybediyor, ref mi reactive mi",
    "gold": [
      "ecc:vue-patterns"
    ],
    "ok": [
      "ecc:vue-review",
      "superpowers:systematic-debugging"
    ]
  },
  {
    "text": "Angular'da standalone component ve signals ile bir form yazmak istiyorum",
    "gold": [
      "ecc:angular-developer"
    ],
    "ok": []
  },
  {
    "text": "FastAPI endpointine async db session dependency'si ekle ve test yaz",
    "gold": [
      "ecc:fastapi-patterns"
    ],
    "ok": [
      "ecc:python-testing"
    ]
  },
  {
    "text": "Django modelime alan ekledim ama migration çakışıyor",
    "gold": [
      "ecc:database-migrations",
      "ecc:django-patterns"
    ],
    "ok": []
  },
  {
    "text": "Django'da login ve CSRF ayarlarını güvenli hale getir",
    "gold": [
      "ecc:django-security"
    ],
    "ok": [
      "security-review",
      "ecc:security-review"
    ]
  },
  {
    "text": "Add validation and a global exception handler to my Spring Boot REST controller",
    "gold": [
      "ecc:springboot-patterns"
    ],
    "ok": [
      "ecc:springboot-security"
    ]
  },
  {
    "text": "Laravel'de kuyruk işi ve policy yazıyorum, yapıyı kur",
    "gold": [
      "ecc:laravel-patterns"
    ],
    "ok": []
  },
  {
    "text": "NestJS modül yapısını düzenle ve bir auth guard ekle",
    "gold": [
      "ecc:nestjs-patterns"
    ],
    "ok": []
  },
  {
    "text": "Rails'te ActiveRecord N+1 sorgularını bul ve düzelt",
    "gold": [
      "ecc:rails-patterns"
    ],
    "ok": []
  },
  {
    "text": "Go servisimde goroutine sızıntısı var gibi, ayrıca table-driven test ekle",
    "gold": [
      "ecc:golang-patterns",
      "ecc:golang-testing"
    ],
    "ok": []
  },
  {
    "text": "Rust'ta borrow checker ile boğuşuyorum, lifetime hatası alıyorum",
    "gold": [
      "ecc:rust-patterns"
    ],
    "ok": [
      "ecc:rust-build"
    ]
  },
  {
    "text": "Android uygulamasında Kotlin coroutines ve flow ile veri akışını düzenle",
    "gold": [
      "ecc:kotlin-coroutines-flows"
    ],
    "ok": [
      "ecc:android-clean-architecture"
    ]
  },
  {
    "text": "SwiftUI ekranında @Observable ile durum yönetimi nasıl olmalı",
    "gold": [
      "ecc:swiftui-patterns"
    ],
    "ok": []
  },
  {
    "text": "Flutter widget testi yazar mısın",
    "gold": [
      "ecc:flutter-test"
    ],
    "ok": [
      "ecc:dart-flutter-patterns"
    ]
  },
  {
    "text": "C++ kodum için GoogleTest kurup birim testler ekleyelim",
    "gold": [
      "ecc:cpp-testing"
    ],
    "ok": [
      "ecc:cpp-test"
    ]
  },
  {
    "text": "Postgres sorgusu 8 saniye sürüyor, index mi eksik bakar mısın",
    "gold": [
      "ecc:postgres-patterns"
    ],
    "ok": []
  },
  {
    "text": "Redis ile cache katmanı ekle, TTL ve invalidation düşün",
    "gold": [
      "ecc:redis-patterns"
    ],
    "ok": []
  },
  {
    "text": "design an analytics table in ClickHouse for 1B events",
    "gold": [
      "ecc:clickhouse-io"
    ],
    "ok": []
  },
  {
    "text": "MySQL tablolarımı optimize etmek istiyorum",
    "gold": [
      "ecc:mysql-patterns"
    ],
    "ok": []
  },
  {
    "text": "Prisma şemasında kullanıcı-gönderi ilişkilerini kur",
    "gold": [
      "ecc:prisma-patterns"
    ],
    "ok": []
  },
  {
    "text": "Dockerfile'ı küçült, multi-stage yap ve compose'a db ekle",
    "gold": [
      "ecc:docker-patterns"
    ],
    "ok": []
  },
  {
    "text": "write kubernetes manifests with probes and resource limits",
    "gold": [
      "ecc:kubernetes-patterns"
    ],
    "ok": []
  },
  {
    "text": "GitHub Actions ile CI/CD kur, main'e push'ta otomatik deploy olsun",
    "gold": [
      "ecc:deployment-patterns"
    ],
    "ok": [
      "ecc:github-ops"
    ]
  },
  {
    "text": "Check my login code for SQL injection and other security holes",
    "gold": [
      "ecc:security-review",
      "security-review"
    ],
    "ok": [
      "static-analysis:semgrep"
    ]
  },
  {
    "text": "Run CodeQL on this repo and tell me what it finds",
    "gold": [
      "static-analysis:codeql"
    ],
    "ok": [
      "static-analysis:codeql-build",
      "static-analysis:sarif-parsing"
    ]
  },
  {
    "text": "Semgrep taraması çalıştır",
    "gold": [
      "static-analysis:semgrep"
    ],
    "ok": [
      "static-analysis:semgrep-scan"
    ]
  },
  {
    "text": "npm bağımlılıklarımın tedarik zinciri riskini denetle",
    "gold": [
      "supply-chain-risk-auditor:supply-chain-risk-auditor"
    ],
    "ok": []
  },
  {
    "text": "Bu APK'yı tersine mühendislikle analiz etmek istiyorum",
    "gold": [
      "reverse-engineer-anything"
    ],
    "ok": []
  },
  {
    "text": "kahve dükkanım için Instagram reel senaryosu yaz",
    "gold": [
      "instagram-agent:ig-reel"
    ],
    "ok": [
      "instagram-agent:ig-caption"
    ]
  },
  {
    "text": "YouTube videom için başlık ve thumbnail fikri bul",
    "gold": [
      "youtube-agent:yt-package"
    ],
    "ok": [
      "higgsfield:higgsfield-youtube-thumbnail"
    ]
  },
  {
    "text": "write chapters for my youtube video from this transcript",
    "gold": [
      "youtube-agent:yt-chapters"
    ],
    "ok": []
  },
  {
    "text": "haftalık sosyal medya içerik planı çıkar",
    "gold": [
      "ignix:content-plan"
    ],
    "ok": [
      "instagram-agent:ig-plan",
      "marketing-skills:social"
    ]
  },
  {
    "text": "landing page'imin dönüşüm oranı düşük, ne yapmalıyım",
    "gold": [
      "marketing-skills:cro"
    ],
    "ok": [
      "marketing-skills:copywriting"
    ]
  },
  {
    "text": "Write a cold email sequence for B2B SaaS founders",
    "gold": [
      "marketing-skills:cold-email"
    ],
    "ok": [
      "marketing-skills:emails"
    ]
  },
  {
    "text": "ürünüm için fiyat paketleri belirlemem lazım",
    "gold": [
      "marketing-skills:pricing"
    ],
    "ok": []
  },
  {
    "text": "sitemde organik trafik düştü, SEO denetimi yap",
    "gold": [
      "marketing-skills:seo-audit"
    ],
    "ok": [
      "ecc:seo"
    ]
  },
  {
    "text": "Add JSON-LD structured data to my product pages",
    "gold": [
      "marketing-skills:schema"
    ],
    "ok": [
      "ecc:seo"
    ]
  },
  {
    "text": "gün içi işlem için hisse tarayıcısı kurmak istiyorum",
    "gold": [
      "day-trader-skill:trader-scanner"
    ],
    "ok": []
  },
  {
    "text": "bütçeme göre pozisyon büyüklüğünü hesapla",
    "gold": [
      "day-trader-skill:trader-budget"
    ],
    "ok": [
      "day-trader-skill:trader-risk"
    ]
  },
  {
    "text": "Set a stop loss and profit targets for my AAPL trade",
    "gold": [
      "day-trader-skill:trader-exit"
    ],
    "ok": [
      "day-trader-skill:trader-risk"
    ]
  },
  {
    "text": "Claude Code okuma komutları için her seferinde izin sormasın",
    "gold": [
      "update-config",
      "fewer-permission-prompts"
    ],
    "ok": []
  },
  {
    "text": "Yeni bir Claude skill'i yazmak istiyorum",
    "gold": [
      "anthropic-skills:skill-creator",
      "example-skills:skill-creator"
    ],
    "ok": [
      "superpowers:writing-skills"
    ]
  },
  {
    "text": "I want to build an MCP server in TypeScript",
    "gold": [
      "example-skills:mcp-builder",
      "ecc:mcp-server-patterns"
    ],
    "ok": []
  },
  {
    "text": "Claude API ile prompt caching ekle, maliyet çok yüksek",
    "gold": [
      "claude-api",
      "example-skills:claude-api"
    ],
    "ok": [
      "ecc:prompt-caching-strategy"
    ]
  },
  {
    "text": "proje notlarını mempalace'e aktar",
    "gold": [
      "mempalace:mine"
    ],
    "ok": [
      "mempalace:mempalace"
    ]
  },
  {
    "text": "dağınık memory kayıtlarımı birleştir ve düzenle",
    "gold": [
      "anthropic-skills:consolidate-memory"
    ],
    "ok": []
  },
  {
    "text": "Bu siteyi kazıyıp ürün fiyatlarını CSV'ye çıkar",
    "gold": [
      "firecrawl:firecrawl-scrape",
      "firecrawl:firecrawl-crawl"
    ],
    "ok": [
      "ecc:data-scraper-agent",
      "firecrawl:firecrawl-map"
    ]
  },
  {
    "text": "latest research on diffusion model distillation, with sources please",
    "gold": [
      "anthropic-skills:deep-research",
      "ecc:deep-research"
    ],
    "ok": [
      "mattpocock-skills:research",
      "firecrawl:firecrawl-research-index"
    ]
  },
  {
    "text": "Remotion ile 20 saniyelik kısa bir video yap",
    "gold": [
      "ecc:remotion-video-creation"
    ],
    "ok": [
      "hyperframes:remotion-to-hyperframes"
    ]
  },
  {
    "text": "make a video in hyperframes with animated captions",
    "gold": [
      "hyperframes:hyperframes"
    ],
    "ok": [
      "hyperframes:hyperframes-cli"
    ]
  },
  {
    "text": "Canva tasarımımı Instagram ve Story boyutlarına çevir",
    "gold": [
      "canva:canva-resize-for-social-media",
      "canva:resize-for-social-media"
    ],
    "ok": []
  },
  {
    "text": "why is this so slow",
    "gold": [
      "ecc:benchmark-optimization-loop"
    ],
    "ok": [
      "superpowers:systematic-debugging",
      "ecc:benchmark"
    ]
  },
  {
    "text": "make it look less boring",
    "gold": [
      "impeccable:impeccable",
      "example-skills:frontend-design"
    ],
    "ok": [
      "hallmark:hallmark",
      "taste-skill:design-taste-frontend",
      "ui-ux-pro-max:ui-ux-pro-max"
    ]
  },
  {
    "text": "this test passes locally but fails on CI, find out why",
    "gold": [
      "superpowers:systematic-debugging",
      "mattpocock-skills:diagnosing-bugs"
    ],
    "ok": []
  },
  {
    "text": "bu hatayı bulamıyorum, bazen çöküyor ama her zaman değil",
    "gold": [
      "superpowers:systematic-debugging",
      "mattpocock-skills:diagnosing-bugs"
    ],
    "ok": []
  },
  {
    "text": "önce testi yazalım sonra KDV hesaplayan fonksiyonu yazalım",
    "gold": [
      "superpowers:test-driven-development",
      "mattpocock-skills:tdd"
    ],
    "ok": [
      "ecc:tdd-workflow"
    ]
  },
  {
    "text": "PR'ımı gözden geçirir misin, bug var mı",
    "gold": [
      "code-review",
      "ecc:code-review"
    ],
    "ok": [
      "mattpocock-skills:code-review",
      "superpowers:requesting-code-review"
    ]
  },
  {
    "text": "bitti demeden önce gerçekten çalıştığını kanıtla",
    "gold": [
      "superpowers:verification-before-completion"
    ],
    "ok": [
      "ecc:verification-loop",
      "run"
    ]
  },
  {
    "text": "reviewer yorumlarını uygulayacağım ama bazıları bence yanlış",
    "gold": [
      "superpowers:receiving-code-review"
    ],
    "ok": []
  },
  {
    "text": "kodu sadeleştir, tekrar eden yerler çok",
    "gold": [
      "simplify"
    ],
    "ok": [
      "ecc:refactor-clean"
    ]
  },
  {
    "text": "Refactor this 800 line function without changing behavior",
    "gold": [
      "ecc:orch-refine-code"
    ],
    "ok": [
      "simplify",
      "ecc:refactor-clean"
    ]
  },
  {
    "text": "PR açıklaması yaz, değişiklikler büyük",
    "gold": [
      "ultimate-coder:pr",
      "mattpocock-skills:pr"
    ],
    "ok": []
  },
  {
    "text": "yeni bir özellik ekleyeceğim, önce fikirleri konuşalım",
    "gold": [
      "superpowers:brainstorming"
    ],
    "ok": [
      "egm:egm-brainstorm"
    ]
  },
  {
    "text": "write a 3 phase implementation plan for the new billing module",
    "gold": [
      "superpowers:writing-plans"
    ],
    "ok": [
      "ecc:plan",
      "ecc:prp-plan"
    ]
  },
  {
    "text": "Next.js ile tam yığın bir blog MVP'si kur",
    "gold": [
      "ecc:orch-build-mvp"
    ],
    "ok": [
      "ecc:nextjs-turbopack"
    ]
  },
  {
    "text": "Unity oyunumda kamera oyuncuyu yumuşak takip etsin, hasar alınca sarsılsın",
    "gold": [
      "disciplines:camera-systems"
    ],
    "ok": [
      "disciplines:game-feel"
    ]
  },
  {
    "text": "oyun için ana menü ve envanter arayüzü tasarla",
    "gold": [
      "disciplines:game-ui-ux"
    ],
    "ok": []
  },
  {
    "text": "design the blockout for a basement level with a loop and a shortcut",
    "gold": [
      "disciplines:level-design"
    ],
    "ok": []
  },
  {
    "text": "Blender'da karakter için LOD'lar çıkarıp Unreal'e aktaracağım",
    "gold": [
      "blender-skills:lod-pipeline",
      "blender-skills:unreal-export"
    ],
    "ok": []
  },
  {
    "text": "korku oyunu için PS1 tarzı terk edilmiş ev modeli lazım",
    "gold": [
      "blender-skills:psx-horror-style"
    ],
    "ok": [
      "blender-skills:indie-horror-aesthetics",
      "blender-skills:set-dressing",
      "blender-skills:environment-artist"
    ]
  },
  {
    "text": "Godot'a aktarmak için modeli hazırla",
    "gold": [
      "blender-skills:godot-export"
    ],
    "ok": [
      "blender-skills:export-pipeline"
    ]
  },
  {
    "text": "pytest fixture'larımı düzenle, çok tekrar var",
    "gold": [
      "ecc:python-testing"
    ],
    "ok": []
  },
  {
    "text": "satış verileri için dashboard'a interaktif grafikler ekle",
    "gold": [
      "dataviz"
    ],
    "ok": [
      "ecc:dashboard-builder"
    ]
  },
  {
    "text": "bu repoyu anlamam lazım, mimarisi nasıl, hangi modül neyi çağırıyor",
    "gold": [
      "graphify"
    ],
    "ok": [
      "ecc:codebase-onboarding",
      "audit-context-building:audit-context"
    ]
  }
]

export const HOLDOUT_SAME: readonly GoldSameTask[] = [
  {
    "task": "Building a zombie shooter in Unreal",
    "message": "also add a reload animation and ammo count",
    "same": true
  },
  {
    "task": "Building a zombie shooter in Unreal",
    "message": "şimdi de testleri yaz",
    "same": true
  },
  {
    "task": "Fixing a Django migration conflict",
    "message": "tamam devam et",
    "same": true
  },
  {
    "task": "Writing a React login form",
    "message": "use the same validation on the signup page too",
    "same": true
  },
  {
    "task": "Blender'da ev modeli yapılıyor",
    "message": "çatıyı biraz daha eğimli yap",
    "same": true
  },
  {
    "task": "Refactoring a Python parser",
    "message": "now rename the helper functions too",
    "same": true
  },
  {
    "task": "Kubernetes deployment yazılıyor",
    "message": "replica sayısını 3 yap",
    "same": true
  },
  {
    "task": "Generating Spanish dubbing of a video",
    "message": "the lip sync is off in the second half, redo that",
    "same": true
  },
  {
    "task": "Making a pptx deck",
    "message": "slayt 4'teki grafiği kaldır",
    "same": true
  },
  {
    "task": "Optimizing a slow Postgres query",
    "message": "what about adding a partial index instead",
    "same": true
  },
  {
    "task": "Setting up CI on GitHub Actions",
    "message": "go on",
    "same": true
  },
  {
    "task": "Writing a YouTube script",
    "message": "ilk 10 saniyeyi daha sert yap",
    "same": true
  },
  {
    "task": "Debugging a flaky test",
    "message": "it only fails when run after the auth suite",
    "same": true
  },
  {
    "task": "Three.js ürün görüntüleyici",
    "message": "gölgeler pikselli duruyor",
    "same": true
  },
  {
    "task": "Landing page copy for a SaaS",
    "message": "make the headline shorter and punchier",
    "same": true
  },
  {
    "task": "Fixing a Django migration conflict",
    "message": "Blender'da bir araba modeli yapalım",
    "same": false
  },
  {
    "task": "Writing a React login form",
    "message": "write a cold email sequence for my agency",
    "same": false
  },
  {
    "task": "Optimizing a slow Postgres query",
    "message": "şimdi Instagram için bir reel senaryosu yaz",
    "same": false
  },
  {
    "task": "Building a zombie shooter in Unreal",
    "message": "can you convert this PDF to Word",
    "same": false
  },
  {
    "task": "Making a pptx deck",
    "message": "bu Dockerfile'ı küçültür müsün",
    "same": false
  },
  {
    "task": "Debugging a flaky test",
    "message": "now write a new test for the pricing module from scratch",
    "same": false
  },
  {
    "task": "Blender'da ev modeli yapılıyor",
    "message": "Blender'da bir sandık daha modelle, ayrı bir prop olarak",
    "same": false
  },
  {
    "task": "Reviewing a PR for a payment service",
    "message": "separate topic: set up a Redis cache for the session store",
    "same": false
  },
  {
    "task": "Refactoring a Python parser",
    "message": "yeni bir Rust CLI aracı yazacağım, sıfırdan",
    "same": false
  },
  {
    "task": "Writing a YouTube script",
    "message": "write the Instagram caption for the same video",
    "same": false
  },
  {
    "task": "Kubernetes deployment yazılıyor",
    "message": "hisse senedi için stop loss hesapla",
    "same": false
  },
  {
    "task": "Making a landing page in Next.js",
    "message": "write a Word report about the page's traffic",
    "same": false
  },
  {
    "task": "Writing unit tests for a billing module",
    "message": "now write unit tests for the shipping module",
    "same": false
  },
  {
    "task": "Writing a Go REST API",
    "message": "şimdi de bir Go REST API yazalım, bu sefer kullanıcı servisi",
    "same": false
  },
  {
    "task": "Dubbing a video with ElevenLabs",
    "message": "şimdi bu videoya YouTube başlığı ve thumbnail bul",
    "same": false
  }
]

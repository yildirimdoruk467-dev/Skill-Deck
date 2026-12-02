// Second held-out test set, written 2026-12-01 by a separate model
// that saw only the skills' own descriptions, never Skill Deck's code, tags or
// earlier results. Made after the first held-out set's misses had been read,
// so this one measures honestly. Never tune the picker against it.
import type { GoldSameTask, GoldTask } from './gold'

export const FRESH_TASKS: readonly GoldTask[] = [
  {
    "text": "Blender'da yüksek poligonlu heykelimi oyun için retopoloji yapıp düşük poligona indirmem lazım",
    "gold": [
      "blender-skills:retopology"
    ],
    "ok": [
      "blender-skills:sculpting",
      "blender-skills:asset-optimization"
    ]
  },
  {
    "text": "Bake the high-poly normal map onto my low-poly rifle and unwrap the UVs cleanly",
    "gold": [
      "blender-skills:texture-workflow",
      "blender-skills:uv-workflow"
    ],
    "ok": [
      "blender-skills:hard-surface"
    ]
  },
  {
    "text": "Blender'da kumaş simülasyonuyla bir bayrak rüzgarda dalgalansın",
    "gold": [
      "blender-skills:cloth-sim"
    ],
    "ok": [
      "blender-skills:physics-sim"
    ]
  },
  {
    "text": "Create collision proxies for my imported rock meshes, going to Unity",
    "gold": [
      "blender-skills:collision-proxy"
    ],
    "ok": [
      "blender-skills:unity-export"
    ]
  },
  {
    "text": "karakterimin saçını Blender'da hair particle ile yapmak istiyorum",
    "gold": [
      "blender-skills:hair-groom"
    ],
    "ok": [
      "blender-skills:character-artist"
    ]
  },
  {
    "text": "Procedurally scatter trees and bushes across a terrain with geometry nodes",
    "gold": [
      "blender-skills:geometry-nodes"
    ],
    "ok": [
      "blender-skills:vegetation-artist"
    ]
  },
  {
    "text": "Blender sahnemi Cycles ile render edeyim, sonra compositing'de bloom ve renk düzeltmesi ekleyelim",
    "gold": [
      "blender-skills:rendering",
      "blender-skills:compositing"
    ],
    "ok": [
      "blender-skills:lighting"
    ]
  },
  {
    "text": "Make a stylized anime cel-shaded character render with outlines",
    "gold": [
      "blender-skills:anime-style"
    ],
    "ok": [
      "blender-skills:materials",
      "blender-skills:character-artist"
    ]
  },
  {
    "text": "Blender'da spor araba modellemek istiyorum, jantlar ve gövde paneli detaylı olsun",
    "gold": [
      "blender-skills:vehicle-artist"
    ],
    "ok": [
      "blender-skills:hard-surface"
    ]
  },
  {
    "text": "Set up a cinematic dolly shot with depth of field in Blender",
    "gold": [
      "blender-skills:camera-cinematography"
    ],
    "ok": [
      "blender-skills:blender-director"
    ]
  },
  {
    "text": "Blender'da patlama, duman ve kıvılcım efekti yap",
    "gold": [
      "blender-skills:vfx-fx"
    ],
    "ok": [
      "blender-skills:physics-sim"
    ]
  },
  {
    "text": "Make an isometric pixel-art style room in Blender for my game",
    "gold": [
      "blender-skills:pixel-art-style",
      "blender-skills:isometric-style"
    ],
    "ok": [
      "blender-skills:lowpoly-style"
    ]
  },
  {
    "text": "Blender'da liminal space tarzı, sonsuz bir ofis koridoru sahnesi kur",
    "gold": [
      "blender-skills:liminal-space-style"
    ],
    "ok": [
      "blender-skills:lighting",
      "blender-skills:set-dressing"
    ]
  },
  {
    "text": "Blender rigid body ile bir kasa yığını yıkılsın",
    "gold": [
      "blender-skills:physics-sim"
    ],
    "ok": []
  },
  {
    "text": "Build a mossy ruined castle environment in Blender with a dark fantasy mood",
    "gold": [
      "blender-skills:fantasy-worlds",
      "blender-skills:environment-artist"
    ],
    "ok": [
      "blender-skills:dark-gritty-mood"
    ]
  },
  {
    "text": "Düşmanlar için davranış ağacı yazalım, blackboard ve utility AI puanlaması olsun",
    "gold": [
      "disciplines:ai-behavior-trees-utility-ai"
    ],
    "ok": [
      "disciplines:game-ai"
    ]
  },
  {
    "text": "In my third-person game the camera clips through walls, fix it",
    "gold": [
      "disciplines:camera-systems"
    ],
    "ok": []
  },
  {
    "text": "Oyunumda tuş atama ve gamepad desteği lazım, oyuncu tuşları değiştirebilsin",
    "gold": [
      "disciplines:input-systems"
    ],
    "ok": []
  },
  {
    "text": "Physics jitters on my moving platforms, I think the timestep is wrong",
    "gold": [
      "disciplines:physics-tuning"
    ],
    "ok": []
  },
  {
    "text": "Vuruşlarda hiç tatmin yok, hit-stop ve ekran sarsıntısı ekleyelim",
    "gold": [
      "disciplines:game-feel"
    ],
    "ok": []
  },
  {
    "text": "Write a dialogue system with Ink for my RPG NPCs, with variables and conditions",
    "gold": [
      "disciplines:dialogue-systems"
    ],
    "ok": [
      "genres:rpg"
    ]
  },
  {
    "text": "oyunum mobilde 20 fps çalışıyor, profiler ile darboğazı bulalım",
    "gold": [
      "disciplines:performance-optimization"
    ],
    "ok": []
  },
  {
    "text": "Generate a consistent sprite set and tileset in one art style for my 2D game",
    "gold": [
      "disciplines:create-game-assets"
    ],
    "ok": []
  },
  {
    "text": "hayatta kalma oyunu: kaynak toplama, craft, açlık ve susuzluk sistemi",
    "gold": [
      "genres:survival-crafting"
    ],
    "ok": []
  },
  {
    "text": "Build a match-3 puzzle game with cascading matches",
    "gold": [
      "genres:puzzle"
    ],
    "ok": []
  },
  {
    "text": "Unity için dissolve efekti veren bir shader yazmak istiyorum",
    "gold": [
      "disciplines:shader-programming"
    ],
    "ok": []
  },
  {
    "text": "Create an FPS in Godot with hitscan weapons, health pickups and mouse look",
    "gold": [
      "genres:fps-shooter"
    ],
    "ok": [
      "disciplines:input-systems"
    ]
  },
  {
    "text": "three.js sahnemde 2000 draw call var, düşürmem lazım",
    "gold": [
      "threejs-performance"
    ],
    "ok": [
      "threejs-geometry"
    ]
  },
  {
    "text": "Add bloom and glow post-processing to my three.js scene",
    "gold": [
      "threejs-postprocessing"
    ],
    "ok": []
  },
  {
    "text": "Animate a GLTF character with clips and crossfades in three.js",
    "gold": [
      "threejs-animation",
      "threejs-loaders"
    ],
    "ok": []
  },
  {
    "text": "Three.js'te 3D nesneleri tıklayıp sürükleyebilmek için raycaster kuralım",
    "gold": [
      "threejs-interaction"
    ],
    "ok": []
  },
  {
    "text": "Textures look washed out in three.js, probably a colour space problem",
    "gold": [
      "threejs-textures"
    ],
    "ok": [
      "threejs-materials"
    ]
  },
  {
    "text": "React bileşenlerim gereksiz yere yeniden render oluyor, memoization lazım",
    "gold": [
      "ecc:react-performance"
    ],
    "ok": [
      "ecc:react-patterns"
    ]
  },
  {
    "text": "my vite build takes forever, tune the config",
    "gold": [
      "ecc:vite-patterns"
    ],
    "ok": []
  },
  {
    "text": "Nuxt 4 ile SSR sayfa yazıyorum, useAsyncData kullanacağım",
    "gold": [
      "ecc:nuxt4-patterns"
    ],
    "ok": [
      "ecc:vue-patterns"
    ]
  },
  {
    "text": "Next.js geliştirme sunucusunu turbopack ile hızlandırmak istiyorum",
    "gold": [
      "ecc:nextjs-turbopack"
    ],
    "ok": []
  },
  {
    "text": "Audit my site for WCAG accessibility: keyboard focus, aria labels, contrast",
    "gold": [
      "ecc:frontend-a11y"
    ],
    "ok": [
      "ecc:accessibility"
    ]
  },
  {
    "text": "Chrome eklentisi yazmak istiyorum, manifest v3 ile",
    "gold": [
      "modern-web-guidance:chrome-extensions"
    ],
    "ok": []
  },
  {
    "text": "Add polished micro-interactions to my UI, easing and spring animations",
    "gold": [
      "ecc:make-interfaces-feel-better"
    ],
    "ok": [
      "ecc:motion-patterns",
      "ecc:motion-foundations"
    ]
  },
  {
    "text": "landing sayfam çok jenerik duruyor, daha özgün ve estetik yapalım",
    "gold": [
      "taste-skill:design-taste-frontend"
    ],
    "ok": [
      "impeccable:impeccable",
      "example-skills:frontend-design"
    ]
  },
  {
    "text": "React Native uygulamamda navigasyon ve uzun liste performansı sorunlu",
    "gold": [
      "ecc:react-native-patterns"
    ],
    "ok": []
  },
  {
    "text": "Set up Playwright end-to-end tests for my checkout flow",
    "gold": [
      "ecc:e2e-testing"
    ],
    "ok": [
      "example-skills:webapp-testing"
    ]
  },
  {
    "text": "React bileşenleri için Testing Library ile test yazalım",
    "gold": [
      "ecc:react-testing"
    ],
    "ok": [
      "ecc:react-test"
    ]
  },
  {
    "text": "Design REST endpoints for orders with pagination, filtering and an error format",
    "gold": [
      "ecc:api-design"
    ],
    "ok": [
      "ecc:backend-patterns"
    ]
  },
  {
    "text": "Tabloya kolon ekleyeceğim, sıfır kesintiyle migration nasıl yapılır",
    "gold": [
      "ecc:database-migrations"
    ],
    "ok": []
  },
  {
    "text": "Celery tasks in my Django app need retries and a beat schedule",
    "gold": [
      "ecc:django-celery"
    ],
    "ok": [
      "ecc:django-patterns"
    ]
  },
  {
    "text": "Spring Boot'ta JPA ilişkileri LazyInitializationException veriyor",
    "gold": [
      "ecc:jpa-patterns"
    ],
    "ok": [
      "ecc:springboot-patterns"
    ]
  },
  {
    "text": "Build a Ktor server that stores data with Exposed ORM",
    "gold": [
      "ecc:kotlin-ktor-patterns",
      "ecc:kotlin-exposed-patterns"
    ],
    "ok": []
  },
  {
    "text": "servis katmanını hexagonal mimariyle ayırmak istiyorum",
    "gold": [
      "ecc:hexagonal-architecture"
    ],
    "ok": []
  },
  {
    "text": "Laravel uygulamamdaki XSS ve mass assignment açıklarını kapatalım",
    "gold": [
      "ecc:laravel-security"
    ],
    "ok": [
      "ecc:laravel-patterns"
    ]
  },
  {
    "text": "TypeScript'te generic tipler ve discriminated union kullanımını düzelt",
    "gold": [
      "ecc:typescript-patterns"
    ],
    "ok": []
  },
  {
    "text": "MyBatis mapper XML'inde dinamik sorgu yazacağım",
    "gold": [
      "ecc:mybatis-patterns"
    ],
    "ok": []
  },
  {
    "text": "Node uygulamamı sunucuda PM2 ile cluster modda çalıştıralım",
    "gold": [
      "ecc:pm2"
    ],
    "ok": []
  },
  {
    "text": "Plan a blue-green deployment with health checks and rollback",
    "gold": [
      "ecc:deployment-patterns"
    ],
    "ok": []
  },
  {
    "text": "Evde Pi-hole kurup reklam engelleyici DNS yapmak istiyorum",
    "gold": [
      "ecc:homelab-pihole-dns"
    ],
    "ok": []
  },
  {
    "text": "Set up a WireGuard VPN so I can reach my home network",
    "gold": [
      "ecc:homelab-wireguard-vpn"
    ],
    "ok": []
  },
  {
    "text": "Cisco switch'imde VLAN yapılandırması yazacağım, IOS komutları",
    "gold": [
      "ecc:cisco-ios-patterns"
    ],
    "ok": [
      "ecc:homelab-vlan-segmentation"
    ]
  },
  {
    "text": "Kotlin kodum için Kotest ve MockK ile test yazalım",
    "gold": [
      "ecc:kotlin-testing"
    ],
    "ok": [
      "ecc:kotlin-test"
    ]
  },
  {
    "text": "Django view'ları için önce test yazarak ilerleyelim",
    "gold": [
      "ecc:django-tdd"
    ],
    "ok": [
      "ecc:django-patterns"
    ]
  },
  {
    "text": "Swift'te protocol tabanlı dependency injection ile test edilebilir kod yaz",
    "gold": [
      "ecc:swift-protocol-di-testing"
    ],
    "ok": []
  },
  {
    "text": "C# kodum için xUnit testleri yazalım",
    "gold": [
      "ecc:csharp-testing"
    ],
    "ok": []
  },
  {
    "text": "Audit this Solidity AMM contract for security flaws",
    "gold": [
      "ecc:defi-amm-security"
    ],
    "ok": []
  },
  {
    "text": "Java projeme Spring Security ve JWT ekleyelim",
    "gold": [
      "ecc:springboot-security"
    ],
    "ok": []
  },
  {
    "text": "I want to hunt for bug bounty vulnerabilities in this web app",
    "gold": [
      "ecc:security-bounty-hunter"
    ],
    "ok": []
  },
  {
    "text": "Repoda sızmış API anahtarı veya gizli bilgi var mı tara",
    "gold": [
      "ecc:security-scan"
    ],
    "ok": [
      "security-review"
    ]
  },
  {
    "text": "Check my config for insecure defaults like hardcoded secrets and permissive CORS",
    "gold": [
      "insecure-defaults:audit"
    ],
    "ok": [
      "ecc:security-scan"
    ]
  },
  {
    "text": "Bu SARIF dosyasını ayrıştırıp bulguları özetle",
    "gold": [
      "static-analysis:sarif-parsing"
    ],
    "ok": []
  },
  {
    "text": "Run OCR on scanned documents and redact personal data",
    "gold": [
      "ecc:nutrient-document-processing"
    ],
    "ok": [
      "anthropic-skills:pdf"
    ]
  },
  {
    "text": "Google Takvim'e toplantı ekle ve Gmail'deki son maili özetle",
    "gold": [
      "anthropic-skills:google-workspace"
    ],
    "ok": [
      "ecc:google-workspace-ops"
    ]
  },
  {
    "text": "Write a README and API docs for this library",
    "gold": [
      "anthropic-skills:docs"
    ],
    "ok": [
      "ecc:update-docs"
    ]
  },
  {
    "text": "Projedeki mimari kararlar için ADR kayıtları yazalım",
    "gold": [
      "ecc:architecture-decision-records"
    ],
    "ok": []
  },
  {
    "text": "Translate my app's locale JSON files into German and French",
    "gold": [
      "ecc:i18n-sync"
    ],
    "ok": []
  },
  {
    "text": "Plan an A/B test for the pricing page and tell me the sample size",
    "gold": [
      "marketing-skills:ab-testing"
    ],
    "ok": [
      "marketing-skills:pricing"
    ]
  },
  {
    "text": "uygulamamın App Store sayfasını optimize et, başlık ve anahtar kelimeler",
    "gold": [
      "marketing-skills:aso"
    ],
    "ok": []
  },
  {
    "text": "Design an in-app paywall and upgrade moments for my mobile app",
    "gold": [
      "marketing-skills:paywalls"
    ],
    "ok": [
      "marketing-skills:pricing"
    ]
  },
  {
    "text": "müşteriler neden aboneliği iptal ediyor, churn'ü nasıl azaltırım",
    "gold": [
      "marketing-skills:churn-prevention"
    ],
    "ok": []
  },
  {
    "text": "Write an Instagram carousel on 5 productivity tips with slide copy",
    "gold": [
      "instagram-agent:ig-carousel"
    ],
    "ok": []
  },
  {
    "text": "YouTube izlenme süresi grafiğimi analiz et, insanlar nerede ayrılıyor",
    "gold": [
      "youtube-agent:yt-retention"
    ],
    "ok": []
  },
  {
    "text": "Write the description and tags for my YouTube video",
    "gold": [
      "youtube-agent:yt-seo"
    ],
    "ok": [
      "youtube-agent:yt-package"
    ]
  },
  {
    "text": "Reel yorumlarına anahtar kelime yazanlara otomatik DM gönderilsin",
    "gold": [
      "ignix:comment-to-dm"
    ],
    "ok": [
      "instagram-agent:ig-dm"
    ]
  },
  {
    "text": "Plan a product launch across channels for my new app",
    "gold": [
      "marketing-skills:launch"
    ],
    "ok": [
      "marketing-skills:marketing-plan"
    ]
  },
  {
    "text": "SaaS ürünüm için bir tavsiye (referral) programı tasarla",
    "gold": [
      "marketing-skills:referrals"
    ],
    "ok": []
  },
  {
    "text": "Give me lead magnet ideas that make people sign up for my newsletter",
    "gold": [
      "marketing-skills:lead-magnets"
    ],
    "ok": []
  },
  {
    "text": "Oyun menüsü için fon müziği, enstrümantal bir parça üret",
    "gold": [
      "elevenlabs-music"
    ],
    "ok": [
      "disciplines:audio-design"
    ]
  },
  {
    "text": "Convert my recording into a different voice while keeping emotion and timing",
    "gold": [
      "elevenlabs-voice-changer"
    ],
    "ok": []
  },
  {
    "text": "Build a voice agent that answers customer calls",
    "gold": [
      "elevenlabs-agents"
    ],
    "ok": [
      "elevenlabs-realtime"
    ]
  },
  {
    "text": "Claude Code'da her dosya düzenlemesinden sonra prettier otomatik çalışsın",
    "gold": [
      "update-config"
    ],
    "ok": [
      "ecc:hookify"
    ]
  },
  {
    "text": "Recommend hooks, MCP servers and subagents for my project",
    "gold": [
      "claude-code-setup:claude-automation-recommender"
    ],
    "ok": []
  },
  {
    "text": "LLM çağrılarında maliyeti düşürmek için basit işleri ucuz modele yönlendirelim",
    "gold": [
      "ecc:cost-aware-llm-pipeline"
    ],
    "ok": [
      "claude-api"
    ]
  },
  {
    "text": "Write an eval harness to measure my agent's pass rate",
    "gold": [
      "ecc:eval-harness"
    ],
    "ok": [
      "ecc:agent-eval"
    ]
  },
  {
    "text": "Claude Code'u Windows'a ilk kez kuruyorum, yardım eder misin",
    "gold": [
      "anthropic-skills:setup-claude"
    ],
    "ok": []
  },
  {
    "text": "Build an agent with tool use using the Anthropic SDK in Python",
    "gold": [
      "claude-api"
    ],
    "ok": [
      "example-skills:claude-api"
    ]
  },
  {
    "text": "Crawl the whole docs site and save every page as markdown",
    "gold": [
      "firecrawl:firecrawl-crawl"
    ],
    "ok": [
      "firecrawl:firecrawl-map"
    ]
  },
  {
    "text": "Bu sitede formu doldurup butona tıklayarak veriyi çekmem gerekiyor",
    "gold": [
      "firecrawl:firecrawl-interact"
    ],
    "ok": []
  },
  {
    "text": "Notify me when a competitor's pricing page changes",
    "gold": [
      "firecrawl:firecrawl-monitor"
    ],
    "ok": []
  },
  {
    "text": "PubMed'de bu konuda makale arayıp literatür taraması yap",
    "gold": [
      "ecc:scientific-db-pubmed-database"
    ],
    "ok": [
      "ecc:scientific-thinking-literature-review"
    ]
  },
  {
    "text": "Bugünkü haberlere göre hangi hisseler hareketli, haber analizi yap",
    "gold": [
      "day-trader-skill:trader-news"
    ],
    "ok": []
  },
  {
    "text": "Backtest: what if I had bought Nvidia in 2020 and held",
    "gold": [
      "day-trader-skill:trader-timemachine"
    ],
    "ok": []
  },
  {
    "text": "Kongre üyelerinin hisse işlemlerini takip etmek istiyorum",
    "gold": [
      "day-trader-skill:trader-pelosi"
    ],
    "ok": []
  },
  {
    "text": "markam için sosyal medya bannerı tasarla",
    "gold": [
      "ui-ux-pro-max:banner-design"
    ],
    "ok": []
  }
]

export const FRESH_SAME: readonly GoldSameTask[] = [
  {
    "task": "Fixing a login bug in a Next.js app",
    "message": "testini de yaz",
    "same": true
  },
  {
    "task": "Blender'da bir sandalye modelliyorum",
    "message": "şimdi renklerini değiştir, daha koyu olsun",
    "same": true
  },
  {
    "task": "Writing a Python CSV parser",
    "message": "also add type hints",
    "same": true
  },
  {
    "task": "Unity'de oyuncu zıplaması yazıyorum",
    "message": "devam",
    "same": true
  },
  {
    "task": "Creating a pitch deck in pptx",
    "message": "make the title slide bigger",
    "same": true
  },
  {
    "task": "Excel'de bütçe tablosu hazırlıyorum",
    "message": "bir de grafik ekle",
    "same": true
  },
  {
    "task": "Refactoring a Go HTTP server",
    "message": "keep going with the handlers",
    "same": true
  },
  {
    "task": "Docker compose dosyasını düzenliyorum",
    "message": "redis servisini de ekle",
    "same": true
  },
  {
    "task": "Designing a landing page hero section",
    "message": "make the button more prominent",
    "same": true
  },
  {
    "task": "Spring Boot controller yazıyoruz",
    "message": "hata yönetimini de ekleyelim",
    "same": true
  },
  {
    "task": "Writing a YouTube script about space",
    "message": "now shorten it to 60 seconds",
    "same": true
  },
  {
    "task": "Postgres sorgusunu optimize ediyoruz",
    "message": "index'i de oluştur",
    "same": true
  },
  {
    "task": "Building a three.js globe",
    "message": "add a glow around it",
    "same": true
  },
  {
    "task": "Instagram reel senaryosu yazıyoruz",
    "message": "hook'u daha güçlü yap",
    "same": true
  },
  {
    "task": "Writing unit tests for a Rust crate",
    "message": "yes, go ahead and run them",
    "same": true
  },
  {
    "task": "Fixing a login bug in a Next.js app",
    "message": "Blender'da bir kılıç modelle",
    "same": false
  },
  {
    "task": "Blender'da bir sandalye modelliyorum",
    "message": "write a SQL query for monthly revenue",
    "same": false
  },
  {
    "task": "Writing a Python CSV parser",
    "message": "create a 10-slide pitch deck",
    "same": false
  },
  {
    "task": "Unity'de oyuncu zıplaması yazıyorum",
    "message": "Instagram için bir caption yaz",
    "same": false
  },
  {
    "task": "Creating a pitch deck in pptx",
    "message": "my docker build keeps failing on COPY",
    "same": false
  },
  {
    "task": "Excel'de bütçe tablosu hazırlıyorum",
    "message": "Kubernetes manifest yaz",
    "same": false
  },
  {
    "task": "Refactoring a Go HTTP server",
    "message": "transcribe this podcast audio",
    "same": false
  },
  {
    "task": "Docker compose dosyasını düzenliyorum",
    "message": "oyuna ses efekti ekleyelim",
    "same": false
  },
  {
    "task": "Designing a landing page hero section",
    "message": "Postgres'te deadlock'u nasıl çözerim",
    "same": false
  },
  {
    "task": "Spring Boot controller yazıyoruz",
    "message": "Remotion ile kısa bir video yapalım",
    "same": false
  },
  {
    "task": "Writing a YouTube script about space",
    "message": "fix the memory leak in my C++ renderer",
    "same": false
  },
  {
    "task": "Postgres sorgusunu optimize ediyoruz",
    "message": "logo için renk paleti öner",
    "same": false
  },
  {
    "task": "Building a three.js globe",
    "message": "Word belgesindeki içindekiler tablosunu güncelle",
    "same": false
  },
  {
    "task": "Instagram reel senaryosu yazıyoruz",
    "message": "SQL injection açığı var mı kontrol et",
    "same": false
  },
  {
    "task": "Writing unit tests for a Rust crate",
    "message": "bu PDF'i özetle",
    "same": false
  }
]

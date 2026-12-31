# Wigloo

**TV sahne, telefonlar oy pusulası.** [English](README.md)

Wigloo, bir oda dolusu arkadaş için açık kaynak bir parti oyunu. Herkes yılını sunar, salon puanlar, gecenin sonunda kupalar dağıtılır. Aralarda çizim, yazı ve tahmin oyunları var. Sunucunuz penguen Waddly.

## Gece nasıl geçer?

1. Ev sahibi yayını kurar, televizyona yansıtır.
2. Konuklar kareyi okutur. Uygulama indirmek ya da hesap açmak yok.
3. Herkes PDF'ini yükler ya da slaytlarını telefonda veya bilgisayarda hazırlar.
4. Sıradakini çark seçer. Salon tepki verir, domates fırlatır, puanlar.
5. Aralarda dokuz oyun var: Laf Cambazı, Sanat Köşesi, Kim Yapar?, Bomba Kimde?, Waddly'yi Vur, Palavra, Casus Kim?, Kıpırdama! ve Kulaktan Kulağa.
6. Oylar verilir, zarflar açılır, kimse eve kupasız gitmez.

En fazla 24 kişi, Türkçe ya da İngilizce. Şimdilik yılbaşı temalı, yeni temalara açığız.

## Evde çalıştır

Node.js 22 ya da üstü yeter. Veritabanı, anahtar ya da hesap gerekmez.

```bash
git clone https://github.com/Zireaelst/wigloo.git
cd wigloo
npm install
npm run parti
```

Terminalde yazan adresi televizyona bağlı bilgisayarda aç. Telefonlar aynı Wi-Fi'da olmalı. Her şey `.data` klasöründe durur.

## İnternete koy

1. [Supabase](https://supabase.com)'de bir proje aç, SQL Editor'de [`supabase/kurulum.sql`](supabase/kurulum.sql) dosyasını çalıştır.
2. Repoyu [Vercel](https://vercel.com)'e al, [`.env.example`](.env.example) içindeki değişkenleri ekle.
3. Supabase'de Authentication > URL Configuration altında Site URL'yi kendi adresin yap, yönlendirme adreslerine `https://adresin/` ekle.
4. Ev sahipleri için en az bir giriş yolu kur:
   - **E-posta bağlantısı:** kendi SMTP sunucunu bağla. Supabase'in kendi postası yalnızca deneme içindir.
   - **Google:** Supabase'de Google girişini aç, düğme kendiliğinden görünür.

Yalnızca yayını kuran giriş yapar. Hiç hesap istemiyorsan `HESAP=0` yaz.

30 gündür kullanılmayan yayınlar fotoğraflarıyla birlikte her gün silinir. Bunun için `CRON_SECRET` gerekir. Saklanan bilgileri değiştirirsen [gizlilik sayfasını](app/gizlilik/page.tsx) da güncelle.

## Katkı

Yeni soru, oyun, tema, dil ve çizimlere açığız. [CONTRIBUTING.md](CONTRIBUTING.md) ile başla. Lisans [MIT](LICENSE).

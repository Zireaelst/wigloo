import { Logo } from "@/components/bits";
import { DilSec } from "@/components/Kapi";
import { dilOku } from "@/lib/dil-sunucu";
import { MARKA, SAKLAMA } from "@/lib/marka";

const TR: [string, string[]][] = [
  ["Kısaca", ["Reklam yok, izleme kodu yok, veri satışı yok. Oyuncular hesap açmaz."]],
  ["Ne saklanır?", [
    "Yayını kuran: giriş için e-posta adresi. Google ile girersen Google'ın paylaştığı ad ve profil resmi adresi de hesap kaydında durur.",
    "Oyuncu: yazdığın ad ve unvan, eklersen selfie, sunumun, çizimlerin, puanların, oyların ve cevapların.",
    "Sayılar: ayda kaç yayın kurulduğu, kaç kişinin katıldığı, kaç oyun oynandığı. Bu sayılar kimseye bağlı değildir.",
    "Deneme sınırı: şifre ve kod denemelerini yavaşlatmak için internet adresinin özeti kısa süreliğine tutulur.",
  ]],
  ["Kim görebilir?", [
    "Yayının kodunu bilen herkes o yayını izleyebilir. Kodu yalnızca davetlilerinle paylaş.",
    "Fotoğrafların bağlantıları tahmin edilemez, ama bağlantının kendisini bilen açabilir. Özel kalması gereken bir şeyi yükleme.",
    "Ödül oyları kimseye isimle gösterilmez. Sunum puanları ise adınla ekranda açılır.",
  ]],
  ["Ne zaman silinir?", [
    `${SAKLAMA} gün hiç kullanılmayan yayın, içindeki fotoğraf ve sunumlarla birlikte kendiliğinden silinir.`,
    "Yayını kuran istediği an ana sayfadan yayını ya da hesabını silebilir. Hesap silinince bütün yayınları da gider.",
    "Oyuncuysan ev sahibinden seni yayından çıkarmasını isteyebilirsin. Yüklediğin fotoğraflar yayın silinince gider.",
  ]],
  ["Nerede durur?", ["Veriler Supabase'de, site Vercel'de çalışır. Bu şirketler kendi güvenlik kayıtlarında internet adresini görebilir.", "Tarayıcında yalnızca girişini, yayın anahtarlarını ve dil seçimini hatırlayan kayıtlar durur."]],
  ["Başkasının fotoğrafı", ["Arkadaşının fotoğrafını eklemeden önce ona sor."]],
];
const EN: [string, string[]][] = [
  ["In short", ["No ads, no trackers, no selling data. Players never create an account."]],
  ["What is stored?", [
    "Hosts: an email address for signing in. If you use Google, the name and profile picture link Google shares are kept in the account record too.",
    "Players: the name and title you type, your selfie if you add one, your presentation, drawings, scores, votes and answers.",
    "Counts: how many shows were created, how many people joined and how many games were played each month. They aren't linked to anyone.",
    "Rate limits: a hash of your internet address is kept briefly to slow down PIN and code guessing.",
  ]],
  ["Who can see it?", [
    "Anyone who knows a show's code can watch that show. Share it only with your guests.",
    "Photo links can't be guessed, but anyone who has the link can open the photo. Don't upload anything that must stay private.",
    "Award votes are never shown with names. Presentation scores do appear on screen with your name.",
  ]],
  ["When is it deleted?", [
    `A show that hasn't been used for ${SAKLAMA} days is deleted automatically, along with its photos and presentations.`,
    "Hosts can delete a show or their account from the home page at any time. Deleting the account deletes all of its shows.",
    "If you're a player, you can ask the host to remove you. Photos you uploaded are deleted together with the show.",
  ]],
  ["Where is it kept?", ["Data is stored with Supabase and the site runs on Vercel. Both may see internet addresses in their own security logs.", "Your browser only keeps your sign-in, show keys and language choice."]],
  ["Photos of other people", ["Ask your friend before you add their photo."]],
];
export default async function Gizlilik() {
  const tr = (await dilOku()) === "tr";
  return (
    <main className="gizli">
      <div className="join-h"><a href="/" aria-label={tr ? "Ana sayfa" : "Home"}><Logo /></a><DilSec /></div>
      <h1>{tr ? "Gizlilik" : "Privacy"}</h1>
      <div className="card">
        {(tr ? TR : EN).map(([b, p]) => <section key={b}><h2>{b}</h2><ul>{p.map((x) => <li key={x}>{x}</li>)}</ul></section>)}
        <section><h2>{tr ? "Soru ve istek" : "Questions and requests"}</h2><p><a href={MARKA.kaynak + "/issues"}>{tr ? "GitHub sayfamızdan yaz" : "Write to us on GitHub"}</a>{tr ? ". Orası herkese açık, kişisel bilgi yazma." : ". It's public, so don't post personal details."}</p></section>
      </div>
    </main>
  );
}

// Oyundaki bütün yazılar: notlar, görevler, ipuçları.
export const INTRO = ['Babaannem üç gündür telefona bakmıyordu.', 'Bu gece, saat 03:33’te o aradı.', '“Eve gel Deniz,” dedi. “Yalnız gel.”', 'Sesi tuhaftı. Yine de yola çıktım.'];

export const NOTES = {
  n_hol: { t: 'Yırtık not', cls: 'torn', b: ['Deniz,', 'Geldiysen sakın oyalanma.', 'Ne duyarsan duy, ne görürsen gör, ışıkları sakın'], s: 'Kâğıdın gerisi yırtılmış.' },
  n_fatura: { t: 'Telefon İdaresi yazısı', cls: 'print', h: 'Hattınız kapatılmıştır', b: ['Sayın Nazlı Aksoy,', 'Ödenmeyen borcunuz nedeniyle evinize ait telefon hattı üç hafta önce kapatılmıştır.', 'Borç ödenene kadar bu hattan arama yapılamaz, bu hat aranamaz.'] , s: 'Peki beni bu gece kim aradı?' },
  n_gunluk: { t: 'Babaannemin günlüğü', b: ['Elli yıldır bu evde onunla yaşıyorum. Elif’imi alan şeyle.', 'Ne olduğunu hiç öğrenemedik. Selim ona isim vermemizi istemedi. “İsim verirsek gelir,” derdi. Biz de sadece “O” dedik.', 'O, insandan üç şey çalar. Önce sesini, sonra yüzünü, en son zamanını.', 'Selim, Elif’ten çalınanları üç emanete sakladı: müzik kutusuna, gümüş aynaya, saatin kalbine. Üçünü bodrumdaki mühre yerleştiren, O’nu geri gönderir.', 'Ben merdivenleri inemiyorum artık. Bunu sen yapacaksın Deniz.'] },
  n_yarim: { t: 'Notun öteki yarısı', cls: 'torn2', b: ['açma. O karanlıkta uyur, ışıkla uyanır.', 'Telefon çalarsa da açma. Arayan ben değilim.', 'Uyandıysa şunları aklından çıkarma:', 'Koşarsan duyar. Fenerin açıksa uzaktan görür. Dolaba girersen bulamaz, yeter ki yanına gelince nefesini tut.', 'Evin dört yerine nazar boncuğu astım. Her biri seni bir kez korur.'] },
  n_dede: { t: 'Dedemin notu', b: ['Nazlı,', 'Kasanın şifresini yine değiştirdim. “Kâğıda yazma,” demiştin, yazmadım.', 'Ama ben de unutuyorum artık. Parmağımla banyo aynasına yazdım. Yalnız buhar olunca görünür.', 'Lazım olursa küvetin sıcak suyunu aç, bekle.', 'Selim'] },
  n_resim: { t: 'Elif’in resmi', pic: 'drawing', b: ['Beş balon, soldan sağa. Her biri başka renk.'] },
  n_kanavice: { t: 'Kanaviçe', pic: 'embroidery', b: ['Babaannem bunu Elif doğduğunda işlemiş.'] },
  n_saat: { t: 'Saatçinin defteri', b: ['Elif’in kaybolduğu an evdeki bütün saatler durdu. 03:33. Bir daha hiçbirini çalıştıramadım.', 'Büyük saati kendi elimle durdurdum. Kalbi onun içinde. Kapağı açılmasın diye yelkovanını söktüm.', 'Yelkovanı takıp saati Elif’in doğduğu dakikaya getirirsen açılır. Nazlı o saati salondaki kanaviçeye işlemişti.', 'Yelkovan nerede diye sorarsan: Nazlı onu her akşam sofraya, Elif’in tabağına koyuyor.'] },
  n_gazete: { t: 'Gazete kupürü, 1974', cls: 'print', h: 'Küçük Elif’ten haber yok', b: ['Saatçi Selim Aksoy’un altı yaşındaki kızı Elif, fırtınalı gecede evinden kayboldu. Bütün kapılar içeriden kilitliydi.', 'Anne Nazlı Aksoy ifadesinde, “Bodrumdan benim sesim geliyordu. Ama ben yukarıdaydım. Elif o sese gitti,” dedi.', 'Jandarma bodrumda kimseyi bulamadı.'] },
  n_mektup: { t: 'Dedemin mektubu', b: ['Bodrumun anahtarı burada. Umarım kimse almak zorunda kalmaz.', 'Mühür odasının demir kapısına harfli kilit taktım. Kelimesi, bu evin kaybettiği isimdir.', 'Aşağıda Nazlı’nın sesini duyarsan cevap verme. Tahta kapının ardında kimse yok.', 'Hiç olmadı.'] },
  n_kayip: { t: 'Kayıp ilanı', cls: 'print poster', h: 'KAYIP', b: ['ELİF AKSOY', 'Altı yaşında. Üzerinde beyaz gecelik vardı.', 'Görenlerin en yakın karakola haber vermesi rica olunur.'] },
  n_son: { t: 'Babaannemin son sayfası', b: ['Üç gün önce bodruma indim. Tahta kapının ardından Elif’im seslendi. “Anne, burası çok karanlık,” dedi.', 'Elli yıl sonra ilk kez inandım. Sürgüyü çektim.', 'Affet beni Deniz. Onu ben çıkardım.', 'Sürgüyü son gücümle geri ittim. Artık o kapının ardında benim sesim var. Yalvarsa da açma.'] },
};
export const NOTE_ORDER = Object.keys(NOTES);

export const ITEMS = { fuse: 'Sigorta', key_study: 'Çalışma odası anahtarı', key_music: 'Müzik odası anahtarı', hand: 'Yelkovan', musicbox: 'Müzik kutusu', mirror: 'Gümüş ayna', heart: 'Saatin kalbi', key_cellar: 'Bodrum anahtarı', key_front: 'Ön kapı anahtarı', bead: 'Nazar boncuğu', flash: 'El feneri' };
export const SYMBOLS = { ay: 'Ay', gunes: 'Güneş', yildiz: 'Yıldız', goz: 'Göz', el: 'El', yilan: 'Yılan' };
export const SYM_SVG = {
  ay: '<path d="M26 7a14 14 0 1 0 8 23A15 15 0 0 1 26 7z"/>', gunes: '<circle cx="20" cy="20" r="7"/><path d="M20 4v5M20 31v5M4 20h5M31 20h5M9 9l3 3M28 28l3 3M31 9l-3 3M12 28l-3 3"/>', yildiz: '<path d="M20 4l4.5 11H36l-9.5 7 3.5 12-10-7.5L10 34l3.5-12L4 15h11.5z"/>',
  goz: '<path d="M4 20c8-12 24-12 32 0-8 12-24 12-32 0z"/><circle cx="20" cy="20" r="5"/>', el: '<path d="M13 22V9a2.5 2.5 0 0 1 5 0v9V6a2.5 2.5 0 0 1 5 0v12V9a2.5 2.5 0 0 1 5 0v14c0 8-3 12-9 12-5 0-7-3-9-7l-3-6c-1-3 3-4 4-2z"/>', yilan: '<path d="M30 8c-6-4-14 0-10 6s14 4 12 11-16 8-22 3M30 8l5-1M30 8l2 5"/>',
};
export const ICON = {
  flash: '<path fill="#a3352a" d="M8 15h17v8H8z"/><path fill="#c9c4b4" d="M25 12h7v14h-7z"/><path fill="#ffe2a0" d="M32 12l3 2v10l-3 2z"/>', fuse: '<rect x="13" y="8" width="14" height="24" rx="3" fill="#e3dccb"/><path fill="#c79a4a" d="M12 7h16v6H12zM12 27h16v6H12z"/>',
  key_study: k('#d2a24c'), key_music: k('#b9c6d0'), key_cellar: k('#8a8378'), key_front: k('#f0cf70'), hand: '<path fill="#dcdccf" d="M20 3l4 8-2.5 1v20a3.5 3.5 0 1 1-3 0V12L16 11z"/>',
  musicbox: '<path fill="#8f3a33" d="M6 18h28v15H6z"/><path fill="#b98a55" d="M5 14h30v5H5z"/><circle cx="20" cy="7" r="3" fill="#e9dcc0"/><path fill="#e9dcc0" d="M20 8l5 6H15z"/>', mirror: '<circle cx="20" cy="14" r="11" fill="#c9d0d4"/><circle cx="20" cy="14" r="8" fill="#5d7480"/><path stroke="#c9d0d4" stroke-width="4" d="M20 25v12"/><path stroke="#a9c0cc" stroke-width="1.5" d="M15 17l7-8"/>',
  heart: '<g fill="#d2a24c"><circle cx="20" cy="20" r="11"/><path d="M18 4h4v32h-4zM4 18h32v4H4z"/><path d="M18 4h4v32h-4z" transform="rotate(45 20 20)"/><path d="M18 4h4v32h-4z" transform="rotate(-45 20 20)"/></g><circle cx="20" cy="20" r="5" fill="#ffb45a"/>',
  bead: '<circle cx="20" cy="20" r="17" fill="#1238b8"/><circle cx="20" cy="20" r="11" fill="#fff"/><circle cx="20" cy="20" r="7.5" fill="#5fb4e8"/><circle cx="20" cy="20" r="3.5" fill="#050505"/>',
};
function k(c) { return `<g fill="none" stroke="${c}" stroke-width="4"><circle cx="11" cy="20" r="6.5"/><path d="M18 20h18M32 20v7M26 20v6"/></g>`; }
export const svg = (body, vb = 40) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${body}</svg>`;
export const ROMAN = ['I', 'II', 'III'];

// Görevler: duruma göre hesaplanır. at: [kat, x, y, z] hedef noktası
export function objectives(S) {
  const f = k => S.flags.has(k), has = k => S.has(k), o = [];
  if (f('finale')) return [{ id: 'kac', run: 1, t: has('key_front') ? 'Kaç! Ön kapıya!' : 'Anahtarı al', at: has('key_front') ? [1, 7.5, 1.2, 12.9] : [0, 7, 0.5, 24.8], h: ['Hol yıkıldı. Mutfaktan salona, salondan hole geç.'] }];
  if (!has('flash')) return [{ id: 'fener', t: 'Bir ışık bul', at: [1, 6.35, 0.9, 7.2], h: ['Holdeki gaz lambasının yanına bak.', 'Fener, sol duvardaki konsolun üstünde.'] }];
  if (!f('phone')) return [{ id: 'tel', t: 'Çalan telefonu aç', at: [1, 6.35, 0.9, 11.65], h: ['Ses ön kapının yanından geliyor.'] }];
  if (!f('power')) return [!has('fuse') && !f('fuseIn') ? { id: 'sig', t: 'Mutfakta yedek sigorta ara', at: [1, 1.43, 0.8, 0.75], h: ['Mutfağa holün sonundaki sol kapıdan girilir.', 'Lavabonun solundaki çekmecelere bak.'] } : { id: 'kutu', t: 'Kilerdeki sigorta kutusunu onar', at: [1, 7.1, 1.45, 3.85], h: ['Kiler mutfağın içinde, buzdolabının yanındaki kapı.', 'Açık şalterlerin toplamı tam istenen amper olmalı.'] }];
  if (!f('hid')) return [{ id: 'sak', run: 1, t: 'Dolaba saklan!', at: [1, 8.57, 1.2, 3.2], h: ['Kilerin köşesinde bir dolap var.', 'O yaklaşınca nefesini tut.'] }];
  if (!f('diary')) return [{ id: 'oda', t: 'Üst kata çık, babaannenin odasına bak', at: [2, 1.75, 0.7, 10.1], h: ['Merdivenden çıkınca soldaki ilk oda.', 'Yatağın üstünde bir defter var.'] }];
  if (!(has('musicbox') && has('mirror') && has('heart'))) {
    if (!has('musicbox')) o.push(!has('key_music') ? { id: 's1', t: 'Ses: Elif’in odasını araştır', at: [2, 2.5, 0.5, 0.6], h: ['Çocuk odası üst katta, banyonun yanında.', 'Oyuncak sandığını aç.'] } : !f('piano') ? { id: 's2', t: 'Ses: Piyanoda Elif’in şarkısını çal', at: [2, 13.4, 0.9, 0.8], h: ['Elif’in resmindeki balonların renklerine bak.', 'Piyano tuşlarında aynı renkler var. Balonları soldan sağa çal.'] } : { id: 's3', t: 'Ses: Müzik kutusunu al', at: [2, 13.95, 1.3, 0.3], h: ['Piyanonun üstünde.'] });
    if (!has('mirror')) o.push(!has('key_study') && !f('studyOpen') ? { id: 'y0', t: 'Yüz: Çalışma odasının anahtarını bul', at: [2, 0.42, 0.65, 9.05], h: ['Babaannenin başucundaki komodine bak.'] } : !f('codeSeen') ? { id: 'y1', t: f('dedeRead') ? 'Yüz: Banyo aynasındaki şifreyi gör' : 'Yüz: Dedenin çalışma odasını araştır', at: f('dedeRead') ? (f('steam') ? [2, 8, 1.5, 0.2] : [2, 10.48, 0.9, 0.7]) : [1, 13.5, 0.85, 6.5], h: f('dedeRead') ? ['Banyo üst katta. Küvetin sıcak suyunu aç.', 'Buhar dolunca aynaya bak.'] : ['Çalışma odası zemin katta, holün sağ tarafında.', 'Masanın üstündeki notu oku.'] } : { id: 'y2', t: 'Yüz: Çalışma odasındaki kasayı aç', at: [1, 15.85, 1.45, 6.6], h: ['Duvardaki karanlık tablonun arkasına bak.', 'Aynada gördüğün sayı günlüğünde yazıyor.'] });
    if (!has('heart')) o.push(!has('hand') && !f('handIn') ? { id: 'z1', t: f('saatRead') ? 'Zaman: Sofradaki yelkovanı al' : 'Zaman: Dedenin saat atölyesini araştır', at: f('saatRead') ? [1, 13.4, 0.8, 1.7] : [1, 13, 0.95, 12.45], h: f('saatRead') ? ['Yemek odası holün sonunda, sağdaki kapı.'] : ['Atölyeye çalışma odasının içinden geçilir.', 'Tezgâhtaki defteri oku.'] } : { id: 'z2', t: 'Zaman: Büyük saati doğru saate kur', at: [1, 15.5, 1.7, 10.8], h: ['Elif’in doğduğu saat salonda, duvardaki kanaviçede.', 'Büyük saat atölyenin doğu duvarında.'] }); return o;
  }
  if (!f('secret')) return [{ id: 'kit', t: 'Kütüphanedeki sembollü kitapları doğru sırayla çek', at: [2, 12.1, 1.2, 7.7], h: ['Her emanetin altına bir sembol ve sıra numarası kazınmış. Günlüğüne bak.', 'Kitapları I, II, III sırasıyla çek.'] }];
  if (!has('key_cellar') && !f('cellarOpen')) return [{ id: 'giz', t: 'Kitaplığın arkasındaki odaya gir', at: [2, 15.52, 0.9, 6.3], h: ['Kütüphanenin arka duvarında bir geçit açıldı.'] }];
  if (!f('cellarOpen')) return [{ id: 'bod', t: 'Merdivenin altındaki bodrum kapısını aç', at: [1, 10, 1.1, 5.9], h: ['Zemin katta, holün sonunda, merdivenin arka yüzünde.'] }];
  if (!f('ironOpen')) return [{ id: 'dem', t: 'Bodrumdaki demir kapının kelimesini bul', at: [0, 7, 1.3, 16.9], h: ['Kelime, bu evin kaybettiği isim.', 'Kapının yanındaki kayıp ilanını oku.'] }];
  return [{ id: 'muh', t: `Emanetleri doğru taşlara yerleştir (${Object.keys(S.placed).length}/3)`, at: [0, 7, 1, 24.8], h: ['Her taşın üstünde bir bilmece yazıyor.', 'Duyarsın ama tutamazsın: ses. Bakarsan seni bulur: ayna. Hep gider, hiç dönmez: zaman.'] }];
}
export const PEDS = [{ k: 'musicbox', r: 'Duyarsın ama tutamazsın.' }, { k: 'mirror', r: 'Bana bakarsan kendini bulursun.' }, { k: 'heart', r: 'Hep gider, hiç dönmez.' }];
export const SYM_COLORS = ['#5a1f1c', '#1f3350', '#2c4a34', '#5a4424', '#3c2436', '#3a3a3a'];

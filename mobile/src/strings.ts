import { getSettings } from './settings';

/** All app text as [English, Simplified Chinese, Malay]. Settings choose a language, or English and Chinese together. */
const text = {
  // tabs
  bookTab: ['Recipes', '食谱', 'Resipi'],
  askTab: ['Ask', '问', 'Tanya'],
  scanTab: ['Scan', '拍', 'Imbas'],
  scoutTab: ['Ideas', '灵感', 'Idea'],
  friendsTab: ['Friends', '亲友', 'Kawan'],

  // recipe book
  morning: ['Good morning', '早安', 'Selamat pagi'],
  afternoon: ['Good afternoon', '午安', 'Selamat petang'],
  evening: ['Good evening', '晚上好', 'Selamat malam'],
  cookThis: ['Cook this today?', '今天煮这道？', 'Masak ini hari ini?'],
  another: ['Pick another', '换一道', 'Pilih yang lain'],
  search: ['Search', '找菜名或材料', 'Cari'],
  all: ['All', '全部', 'Semua'],
  Chinese: ['Chinese', '中餐', 'Cina'],
  Malay: ['Malay', '马来餐', 'Melayu'],
  Indian: ['Indian', '印度餐', 'India'],
  Nyonya: ['Nyonya', '娘惹菜', 'Nyonya'],
  Sabah: ['Sabah', '沙巴', 'Sabah'],
  Sarawak: ['Sarawak', '砂拉越', 'Sarawak'],
  Other: ['Other', '其他', 'Lain-lain'],
  emptyBook: ['Your book is empty. Photograph your first recipe page.', '食谱还是空的，先拍一页吧。', 'Buku anda masih kosong. Ambil gambar halaman resipi yang pertama.'],
  noMatch: ['No recipe matches. Try another word.', '找不到，换个词试试。', 'Tiada resipi yang sepadan. Cuba perkataan lain.'],
  scanFirst: ['Scan a page', '拍一页食谱', 'Imbas halaman'],
  offline: ['No connection. Showing your last saved list.', '没有网络，显示上次的食谱。', 'Tiada sambungan. Ini senarai terakhir yang disimpan.'],
  questionsWaiting: ['Questions for Mum', '有问题要问妈妈', 'Soalan untuk Mak'],

  // ask
  askTitle: ['Ask while you cook', '边煮边问', 'Tanya sambil memasak'],
  askHint: ['Tap the mic and ask in Mandarin, Malay, English or a mix. Tap again when done.', '点麦克风，华语、马来语、英语或混着说都可以，说完再点一下。', 'Tekan mikrofon dan tanya dalam bahasa Melayu, Mandarin, Inggeris atau campur. Tekan lagi bila selesai.'],
  askVoice: ['Tap to ask', '点一下提问', 'Tekan untuk tanya'],
  listening: ['Listening. Tap when done.', '在听，说完点一下', 'Sedang dengar. Tekan bila selesai.'],
  thinking: ['Looking in your book', '正在翻食谱', 'Sedang cari dalam buku'],
  askPlaceholder: ['Or type here', '或打字', 'Atau taip di sini'],
  ask: ['Ask', '问', 'Tanya'],
  playAgain: ['Play again', '再听一次', 'Dengar lagi'],

  fixQuestion: ['Heard wrong? Fix it', '听错了？改一改', 'Silap dengar? Betulkan'],

  // scan
  scanTitle: ['Add a page', '加一页食谱', 'Tambah halaman'],
  scanHint: ['Photograph one page of the recipe book, or pick a photo.', '拍一页食谱，或选一张照片。', 'Ambil gambar satu halaman buku resipi, atau pilih gambar.'],
  takePhoto: ['Take photo', '拍照', 'Ambil gambar'],
  choosePhoto: ['Choose photo', '选照片', 'Pilih gambar'],
  uploading: ['Uploading the page', '上传中', 'Memuat naik halaman'],
  reading: ['Reading the handwriting', '读字中', 'Membaca tulisan tangan'],
  structuring: ['Sorting the recipe', '整理中', 'Menyusun resipi'],
  checking: ['Looking for vague amounts', '检查份量', 'Mencari sukatan yang kurang jelas'],
  scanned: ['Page added', '加好了', 'Halaman ditambah'],
  hasQuestions: ['There are a few questions for Mum.', '有几个问题要问妈妈。', 'Ada beberapa soalan untuk Mak.'],
  noQuestions: ['Nothing vague found.', '份量都清楚。', 'Semua sukatan jelas.'],
  openRecipe: ['Open recipe', '看食谱', 'Buka resipi'],
  scanAnother: ['Scan another page', '再拍一页', 'Imbas halaman lain'],

  // recipe
  back: ['Back', '返回', 'Kembali'],
  loading: ['Loading', '加载中', 'Memuatkan'],
  quickCheck: ['Ask Mum', '问妈妈', 'Tanya Mak'],
  answerVoice: ['Answer by voice', '语音回答', 'Jawab dengan suara'],
  recording: ['Listening. Tap to send.', '说完点一下', 'Sedang dengar. Tekan untuk hantar.'],
  sending: ['Saving her answer', '保存中', 'Menyimpan jawapan Mak'],
  send: ['Send', '发送', 'Hantar'],
  ingredients: ['Ingredients', '材料', 'Bahan'],
  steps: ['Steps', '做法', 'Cara masak'],
  original: ['Her page', '原稿', 'Tulisan Mak'],
  noImage: ['This recipe has no page photo.', '这份食谱没有照片。', 'Resipi ini tiada gambar halaman.'],
  voiceConfirmed: ['Mum confirmed', '妈妈确认', 'Mak sahkan'],
  handwritten: ['Handwritten', '手写', 'Tulisan tangan'],
  edited: ['Edited', '已修改', 'Diubah'],
  online: ['From the web', '来自网络', 'Dari web'],
  verified: ['Complete', '完整', 'Lengkap'],
  needsCheck: ['Ask Mum', '待确认', 'Tanya Mak'],
  edit: ['Edit', '修改', 'Ubah'],
  share: ['Share', '分享', 'Kongsi'],
  compare: ['Ideas', '灵感', 'Idea'],
  keepInBook: ['Save to my book', '存进我的食谱', 'Simpan ke buku saya'],
  keepHint: ['Save it to your own book to edit or share it.', '存进自己的食谱后，就可以修改和分享。', 'Simpan ke buku anda untuk mengubah atau berkongsi.'],
  oldHint: ['This page was saved before recipes became private, so everyone can see it. Save it to your book to make it yours.', '这页是旧版存的，大家都看得到。存进你的食谱，就变成私人的。', 'Halaman ini disimpan sebelum resipi menjadi peribadi, jadi semua orang boleh melihatnya. Simpan ke buku anda untuk menjadikannya milik anda.'],
  saved: ['Saved to your book', '已存进食谱', 'Disimpan ke buku anda'],
  inspiredBy: ['Changes inspired by', '参考了', 'Perubahan diilhamkan oleh'],

  // edit
  editTitle: ['Edit recipe', '修改食谱', 'Ubah resipi'],
  dishName: ['Dish name', '菜名', 'Nama masakan'],
  picture: ['Picture', '图片', 'Gambar'],
  cuisine: ['Cuisine', '菜系', 'Jenis masakan'],
  amount: ['Amount', '份量', 'Sukatan'],
  ingredient: ['Ingredient', '材料', 'Bahan'],
  step: ['What to do', '怎么做', 'Apa perlu dibuat'],
  note: ['Note', '备注', 'Nota'],
  addIngredient: ['Add ingredient', '加材料', 'Tambah bahan'],
  addStep: ['Add step', '加步骤', 'Tambah langkah'],
  remove: ['Remove', '删掉', 'Buang'],
  putBack: ['Put back', '放回', 'Letak semula'],
  moveUp: ['Move up', '上移', 'Naik'],
  moveDown: ['Move down', '下移', 'Turun'],
  save: ['Save changes', '保存修改', 'Simpan perubahan'],
  savingChanges: ['Saving', '保存中', 'Menyimpan'],
  editHint: ['Lines you change are marked Edited. Her page photo is never changed.', '改过的会标“已修改”，原稿照片不会变。', 'Baris yang anda ubah ditanda Diubah. Gambar halaman Mak tidak berubah.'],
  needName: ['Please give the dish a name.', '请写菜名。', 'Sila beri nama masakan.'],
  discardTitle: ['Leave without saving?', '不保存就离开？', 'Keluar tanpa simpan?'],
  discard: ['Leave without saving', '不保存', 'Keluar tanpa simpan'],
  stay: ['Keep editing', '继续修改', 'Terus mengubah'],
  deleteRecipe: ['Delete this recipe', '删除这份食谱', 'Padam resipi ini'],
  deleteTitle: ['Delete this recipe and its photos? This can’t be undone.', '删除食谱和照片？删了就找不回来。', 'Padam resipi ini dan gambarnya? Ia tidak boleh dikembalikan.'],
  keep: ['Keep it', '留着', 'Jangan padam'],

  // pictures
  changePhoto: ['Change the dish picture', '换菜的图片', 'Tukar gambar masakan'],
  photoTitle: ['A picture of this dish', '这道菜的图片', 'Gambar masakan ini'],
  useDrawing: ['Use the drawing instead', '改用图案', 'Guna lukisan'],
  orDrawing: ['Or pick a drawing', '或选一个图案', 'Atau pilih lukisan'],
  yourPhoto: ['Your photo', '你的照片', 'Gambar anda'],
  cancel: ['Cancel', '取消', 'Batal'],
  profilePicture: ['Profile picture', '头像', 'Gambar profil'],
  mumDrawing: ['Mum', '妈妈', 'Mak'],

  // ideas
  scoutTitle: ['See how others cook it', '看看别人怎么煮', 'Lihat cara orang lain masak'],
  scoutHint: ['Pick your dish. The app searches recipe websites and shows what they do differently.', '选一道菜，帮你上网找不同做法，和你的比一比。', 'Pilih masakan anda. Aplikasi akan mencari laman resipi dan menunjukkan apa yang berbeza.'],
  yourDish: ['Your dish', '你的菜', 'Masakan anda'],
  otherDish: ['Another dish', '别的菜', 'Masakan lain'],
  otherDishPlaceholder: ['Name a dish', '写菜名', 'Nama masakan'],
  wish: ['What would you like to try?', '想试什么？', 'Apa yang anda mahu cuba?'],
  wishLight: ['Less oil', '少油', 'Kurang minyak'],
  wishTender: ['More tender', '更嫩滑', 'Lebih lembut'],
  wishSpicy: ['Spicier', '辣一点', 'Lebih pedas'],
  wishFast: ['Faster', '快一点', 'Lebih cepat'],
  wishFestive: ['For a feast', '宴客', 'Untuk kenduri'],
  wishPlaceholder: ['Anything else', '其他想法', 'Idea lain'],
  scoutGo: ['Search the web', '上网找', 'Cari di web'],
  scoutSay: ['Say it', '用说的', 'Sebut'],
  scout1: ['Searching recipe websites', '正在找食谱网站', 'Mencari laman resipi'],
  scout2: ['Reading what they do', '正在看他们的做法', 'Membaca cara mereka'],
  scout3: ['Comparing with your recipe', '正在和你的食谱比较', 'Membandingkan dengan resipi anda'],
  scoutWait: ['This can take up to a minute.', '最多一分钟。', 'Ini mungkin mengambil masa seminit.'],
  scoutPrivacy: ['Only the dish name, main ingredients and your wish are searched.', '只会搜寻菜名、主要材料和你的想法。', 'Hanya nama masakan, bahan utama dan permintaan anda yang dicari.'],
  openSite: ['Open the website', '打开网站', 'Buka laman web'],
  yours: ['Yours', '你的', 'Anda'],
  theirs: ['Theirs', '他们的', 'Mereka'],
  notWritten: ['Not written', '没写', 'Tidak ditulis'],
  tryThis: ['Try this', '想试', 'Cuba ini'],
  chosen: ['Chosen', '已选', 'Dipilih'],
  aiNote: ['Summarised by AI. Open the website to check.', 'AI 整理，请打开网站核对。', 'Diringkaskan oleh AI. Buka laman web untuk semak.'],
  newSearch: ['New search', '重新找', 'Carian baharu'],
  seeDifference: ['See the difference', '看看有什么不同', 'Lihat perbezaan'],
  adapting: ['Writing your new version', '正在写新版本', 'Menulis versi baharu anda'],
  adaptTitle: ['Your recipe, with changes', '改过的版本', 'Resipi anda, dengan perubahan'],
  adaptHint: ['Your original stays as it is.', '原来的食谱不会变。', 'Resipi asal anda kekal.'],
  changed: ['Changed', '改了', 'Diubah'],
  added: ['Added', '加了', 'Ditambah'],
  removed: ['Left out', '拿掉', 'Dibuang'],
  same: ['Same as before', '和原来一样', 'Sama seperti dahulu'],
  saveVersion: ['Save as a new recipe', '存成新食谱', 'Simpan sebagai resipi baharu'],

  // share
  shareTitle: ['Send it as a card', '做成卡片分享', 'Hantar sebagai kad'],
  market: ['Market', '巴刹', 'Pasar'],
  picnic: ['Picnic', '野餐', 'Berkelah'],
  night: ['Night', '夜市', 'Malam'],
  message: ['Add a message', '写一句话', 'Tambah mesej'],
  sendLink: ['Send recipe link', '发送食谱链接', 'Hantar pautan resipi'],
  sendPicture: ['Send card as picture', '发送卡片图片', 'Hantar kad sebagai gambar'],
  shareHint: ['Anyone with the link can read this recipe and see its dish photo. Her page photo and notes stay private.', '有链接的人都能看这份食谱和菜的照片。原稿照片和备注不会公开。', 'Sesiapa yang ada pautan boleh membaca resipi ini dan melihat gambar masakannya. Gambar halaman Mak dan nota kekal peribadi.'],
  isShared: ['This recipe has a public link.', '这份食谱已有公开链接。', 'Resipi ini ada pautan awam.'],
  stopSharing: ['Stop sharing', '停止分享', 'Henti kongsi'],
  stopped: ['The link no longer works.', '链接已失效。', 'Pautan itu tidak lagi berfungsi.'],
  sentTitle: ['Off it goes!', '送出去了！', 'Sudah dihantar!'],
  sharedWithYou: ['A recipe for you', '有人分享食谱给你', 'Resipi untuk anda'],
  from: ['From', '来自', 'Daripada'],

  // friends
  friendsTitle: ['Friends’ kitchens', '亲友的厨房', 'Dapur kawan-kawan'],
  friendsHint: ['Friends can read every recipe in your book, and you can read theirs.', '亲友可以看你所有的食谱，你也可以看他们的。', 'Kawan boleh membaca semua resipi dalam buku anda, dan anda boleh membaca resipi mereka.'],
  yourKitchen: ['Your kitchen', '你的厨房', 'Dapur anda'],
  inviteCode: ['Invite code', '邀请码', 'Kod jemputan'],
  invite: ['Invite a friend', '邀请亲友', 'Jemput kawan'],
  renameKitchen: ['Change name or picture', '改名字或头像', 'Tukar nama atau gambar'],
  haveCode: ['Got a code?', '有邀请码？', 'Ada kod?'],
  codePlaceholder: ['Code', '6位邀请码', 'Kod'],
  join: ['Join', '加入', 'Sertai'],
  joined: ['You’re connected!', '连上了！', 'Anda sudah berhubung!'],
  noFriends: ['No friends yet. Send your code to someone you swap recipes with.', '还没有亲友。把邀请码发给常交流食谱的人。', 'Belum ada kawan. Hantar kod anda kepada orang yang suka bertukar resipi.'],
  noFriendRecipes: ['No recipes yet', '还没有食谱', 'Belum ada resipi'],
  removeFriend: ['Remove', '移除', 'Buang'],
  removeFriendTitle: ['Remove this friend? You will stop seeing each other’s recipes, and your code will change.', '移除这位亲友？你们将看不到对方的食谱，邀请码也会更换。', 'Buang kawan ini? Anda berdua tidak lagi dapat melihat resipi masing-masing, dan kod anda akan bertukar.'],

  // settings
  settings: ['Settings', '设定', 'Tetapan'],
  kitchenName: ['Kitchen name', '厨房名字', 'Nama dapur'],
  kitchenNameHint: ['Friends see this name and picture.', '亲友会看到这个名字和头像。', 'Kawan nampak nama dan gambar ini.'],
  saveName: ['Save', '保存', 'Simpan'],
  language: ['Language', '语言', 'Bahasa'],
  soundSection: ['Sound', '声音', 'Bunyi'],
  sounds: ['App sounds', '按钮声音', 'Bunyi aplikasi'],
  volume: ['Volume', '音量', 'Kelantangan'],
  soft: ['Soft', '小', 'Perlahan'],
  medium: ['Medium', '中', 'Sederhana'],
  loud: ['Loud', '大', 'Kuat'],
  vibrate: ['Vibrate on tap', '按下时震动', 'Bergetar bila ditekan'],
  speak: ['Read answers aloud', '自动读出答案', 'Baca jawapan dengan kuat'],
  cooking: ['Cooking', '煮食', 'Memasak'],
  awake: ['Keep screen on', '保持屏幕亮着', 'Skrin sentiasa hidup'],
  privacy: ['Privacy', '隐私', 'Privasi'],
  privacyText: [
    'Your recipes are visible to you and your friends. A recipe becomes public only if you send its link. Your book is tied to this phone: uninstalling the app can lose access to it.',
    '只有你和亲友看得到你的食谱。发送链接后，有链接的人才看得到那一份。食谱和这台手机绑定，删除应用后可能无法找回。',
    'Resipi anda hanya dilihat oleh anda dan kawan anda. Resipi menjadi awam hanya jika anda menghantar pautannya. Buku anda terikat pada telefon ini: jika aplikasi dibuang, anda mungkin tidak dapat membukanya lagi.',
  ],

  // errors
  errorGeneric: ['Something went wrong. Please try again.', '出了点问题，请再试一次。', 'Ada masalah. Cuba sekali lagi.'],
  errorNetwork: ['Can’t connect. Check the internet and try again.', '连不上，请检查网络再试。', 'Tidak dapat berhubung. Semak internet dan cuba lagi.'],
  errorCamera: ['Please allow the camera to take a photo.', '请允许使用相机。', 'Benarkan kamera untuk mengambil gambar.'],
  errorMic: ['Please allow the microphone to record.', '请允许使用麦克风。', 'Benarkan mikrofon untuk merakam.'],

  // browser prototype
  demoBanner: ['Prototype with sample recipes. Nothing is saved.', '样本原型，不会保存。', 'Prototaip dengan resipi contoh. Tiada apa yang disimpan.'],
  demoBack: ['Back to the project page and Android app', '回到项目页面', 'Kembali ke halaman projek dan aplikasi Android'],
  demoAskHint: ['Tap the mic for a sample question, or type one about steamed egg, kari ayam or dhal.', '点麦克风听样本问题，或打字问蒸水蛋、kari ayam 或 dhal。', 'Tekan mikrofon untuk soalan contoh, atau taip soalan tentang telur kukus, kari ayam atau dhal.'],
  demoAsk: ['Hear a sample question', '听样本问题', 'Dengar soalan contoh'],
  demoScanHint: ['The prototype reads this sample page. The Android app uses your camera.', '原型只读这张样本，安卓应用会用你的相机。', 'Prototaip membaca halaman contoh ini. Aplikasi Android menggunakan kamera anda.'],
  demoScan: ['Scan the sample page', '拍样本', 'Imbas halaman contoh'],
  demoAnswer: ['Use a sample voice answer', '用样本语音回答', 'Guna jawapan suara contoh'],
  demoScout: ['The prototype shows a saved web search from 7 December 2026. The Android app searches live.', '原型显示 2026年12月7日 的搜寻结果，安卓应用会即时搜寻。', 'Prototaip menunjukkan carian web yang disimpan pada 7 Disember 2026. Aplikasi Android mencari secara langsung.'],
  demoNoSearch: ['No saved search for this sample. Try steamed egg, kari ayam or dhal.', '这个样本没有搜寻结果，试试蒸水蛋、kari ayam 或 dhal。', 'Tiada carian untuk contoh ini. Cuba telur kukus, kari ayam atau dhal.'],
  demoShare: ['In the Android app, this opens WhatsApp and your other apps.', '在安卓应用里，这会打开 WhatsApp 等应用。', 'Dalam aplikasi Android, ini membuka WhatsApp dan aplikasi lain.'],
  demoFriend: ['Sample friend', '样本亲友', 'Kawan contoh'],
} as const satisfies Record<string, readonly [string, string, string]>;

export type TextKey = keyof typeof text;

function show([en, zh, ms]: readonly [string, string, string]): string {
  const { lang } = getSettings();
  if (lang === 'ms') return ms;
  if (lang === 'en' || en === zh) return en;
  if (lang === 'zh') return zh;
  return en.length > 16 ? `${en}\n${zh}` : `${en} ${zh}`;
}

export const s = new Proxy({} as Record<TextKey, string>, { get: (_, key) => (key in text ? show(text[key as TextKey]) : undefined) });

/** Both languages separately, for stacked labels. The second is empty when one language is chosen. */
export function pair(key: TextKey): [string, string] {
  const [en, zh, ms] = text[key];
  const { lang } = getSettings();
  if (lang === 'ms') return [ms, ''];
  return lang === 'en' ? [en, ''] : lang === 'zh' ? [zh, ''] : [en, zh];
}

/** For narrow places: Chinese under the English instead of beside it. */
export const stacked = (key: TextKey) => pair(key).filter(Boolean).join('\n');

export const counts = {
  page: (i: number, st: number) => show([`${i} ${i === 1 ? 'ingredient' : 'ingredients'}, ${st} ${st === 1 ? 'step' : 'steps'}`, `${i} 样材料，${st} 个步骤`, `${i} bahan, ${st} langkah`]),
  tryChanges: (n: number) => show([`Try ${n} ${n === 1 ? 'change' : 'changes'}`, `试 ${n} 个改变`, `Cuba ${n} perubahan`]),
};

export const inviteMessage = (code: string, url: string) =>
  getSettings().lang === 'ms'
    ? `Jom bertukar resipi dengan saya dalam Mak's Buku. Kod saya ${code}.\n${url}`
    : `Swap recipes with me in Mak's Buku. My code is ${code}.\n来和我交流食谱，邀请码是 ${code}。\n${url}`;
export const shareMessage = (title: string, message: string, url: string) => `${title}\n${message ? `${message}\n` : ''}${url}`;

import { getSettings } from './settings';

/** All app text as [English, Simplified Chinese]. Settings choose one or both. */
const text = {
  // tabs
  bookTab: ['Recipes', '食谱'],
  askTab: ['Ask', '问'],
  scanTab: ['Scan', '拍'],
  scoutTab: ['Ideas', '灵感'],
  friendsTab: ['Friends', '亲友'],

  // recipe book
  morning: ['Good morning', '早安'],
  afternoon: ['Good afternoon', '午安'],
  evening: ['Good evening', '晚上好'],
  cookThis: ['Cook this today?', '今天煮这道？'],
  another: ['Pick another', '换一道'],
  search: ['Search', '找菜名或材料'],
  all: ['All', '全部'],
  Chinese: ['Chinese', '中餐'],
  Malay: ['Malay', '马来餐'],
  Indian: ['Indian', '印度餐'],
  Nyonya: ['Nyonya', '娘惹菜'],
  Sabah: ['Sabah', '沙巴'],
  Sarawak: ['Sarawak', '砂拉越'],
  Other: ['Other', '其他'],
  emptyBook: ['Your book is empty. Photograph your first recipe page.', '食谱还是空的，先拍一页吧。'],
  noMatch: ['No recipe matches. Try another word.', '找不到，换个词试试。'],
  scanFirst: ['Scan a page', '拍一页食谱'],
  offline: ['No connection. Showing your last saved list.', '没有网络，显示上次的食谱。'],
  questionsWaiting: ['Questions for Mum', '有问题要问妈妈'],

  // ask
  askTitle: ['Ask while you cook', '边煮边问'],
  askHint: ['Tap the mic and ask in Mandarin, English or both. Tap again when done.', '点麦克风，用华语或英语问，说完再点一下。'],
  askVoice: ['Tap to ask', '点一下提问'],
  listening: ['Listening. Tap when done.', '在听，说完点一下'],
  thinking: ['Looking in your book', '正在翻食谱'],
  askPlaceholder: ['Or type here', '或打字'],
  ask: ['Ask', '问'],
  playAgain: ['Play again', '再听一次'],

  // scan
  scanTitle: ['Add a page', '加一页食谱'],
  scanHint: ['Photograph one page of the recipe book, or pick a photo.', '拍一页食谱，或选一张照片。'],
  takePhoto: ['Take photo', '拍照'],
  choosePhoto: ['Choose photo', '选照片'],
  uploading: ['Uploading the page', '上传中'],
  reading: ['Reading the handwriting', '读字中'],
  structuring: ['Sorting the recipe', '整理中'],
  checking: ['Looking for vague amounts', '检查份量'],
  scanned: ['Page added', '加好了'],
  hasQuestions: ['There are a few questions for Mum.', '有几个问题要问妈妈。'],
  noQuestions: ['Nothing vague found.', '份量都清楚。'],
  openRecipe: ['Open recipe', '看食谱'],
  scanAnother: ['Scan another page', '再拍一页'],

  // recipe
  back: ['Back', '返回'],
  loading: ['Loading', '加载中'],
  quickCheck: ['Ask Mum', '问妈妈'],
  answerVoice: ['Answer by voice', '语音回答'],
  recording: ['Listening. Tap to send.', '说完点一下'],
  sending: ['Saving her answer', '保存中'],
  send: ['Send', '发送'],
  ingredients: ['Ingredients', '材料'],
  steps: ['Steps', '做法'],
  original: ['Her page', '原稿'],
  noImage: ['This recipe has no page photo.', '这份食谱没有照片。'],
  voiceConfirmed: ['Mum confirmed', '妈妈确认'],
  handwritten: ['Handwritten', '手写'],
  edited: ['Edited', '已修改'],
  online: ['From the web', '来自网络'],
  verified: ['Complete', '完整'],
  needsCheck: ['Ask Mum', '待确认'],
  edit: ['Edit', '修改'],
  share: ['Share', '分享'],
  compare: ['Ideas', '灵感'],
  keepInBook: ['Save to my book', '存进我的食谱'],
  keepHint: ['Save it to your own book to edit or share it.', '存进自己的食谱后，就可以修改和分享。'],
  oldHint: ['This page was saved before recipes became private, so everyone can see it. Save it to your book to make it yours.', '这页是旧版存的，大家都看得到。存进你的食谱，就变成私人的。'],
  saved: ['Saved to your book', '已存进食谱'],
  inspiredBy: ['Changes inspired by', '参考了'],

  // edit
  editTitle: ['Edit recipe', '修改食谱'],
  dishName: ['Dish name', '菜名'],
  picture: ['Picture', '图案'],
  cuisine: ['Cuisine', '菜系'],
  amount: ['Amount', '份量'],
  ingredient: ['Ingredient', '材料'],
  step: ['What to do', '怎么做'],
  note: ['Note', '备注'],
  addIngredient: ['Add ingredient', '加材料'],
  addStep: ['Add step', '加步骤'],
  remove: ['Remove', '删掉'],
  putBack: ['Put back', '放回'],
  moveUp: ['Move up', '上移'],
  moveDown: ['Move down', '下移'],
  save: ['Save changes', '保存修改'],
  savingChanges: ['Saving', '保存中'],
  editHint: ['Lines you change are marked Edited. Her page photo is never changed.', '改过的会标“已修改”，原稿照片不会变。'],
  needName: ['Please give the dish a name.', '请写菜名。'],
  discardTitle: ['Leave without saving?', '不保存就离开？'],
  discard: ['Leave without saving', '不保存'],
  stay: ['Keep editing', '继续修改'],
  deleteRecipe: ['Delete this recipe', '删除这份食谱'],
  deleteTitle: ['Delete this recipe and its photo? This can’t be undone.', '删除食谱和照片？删了就找不回来。'],
  keep: ['Keep it', '留着'],

  // ideas
  scoutTitle: ['See how others cook it', '看看别人怎么煮'],
  scoutHint: ['Pick your dish. The app searches recipe websites and shows what they do differently.', '选一道菜，帮你上网找不同做法，和你的比一比。'],
  yourDish: ['Your dish', '你的菜'],
  otherDish: ['Another dish', '别的菜'],
  otherDishPlaceholder: ['Name a dish', '写菜名'],
  wish: ['What would you like to try?', '想试什么？'],
  wishLight: ['Less oil', '少油'],
  wishTender: ['More tender', '更嫩滑'],
  wishSpicy: ['Spicier', '辣一点'],
  wishFast: ['Faster', '快一点'],
  wishFestive: ['For a feast', '宴客'],
  wishPlaceholder: ['Anything else', '其他想法'],
  scoutGo: ['Search the web', '上网找'],
  scoutSay: ['Say it', '用说的'],
  scout1: ['Searching recipe websites', '正在找食谱网站'],
  scout2: ['Reading what they do', '正在看他们的做法'],
  scout3: ['Comparing with your recipe', '正在和你的食谱比较'],
  scoutWait: ['This can take up to a minute.', '最多一分钟。'],
  scoutPrivacy: ['Only the dish name, main ingredients and your wish are searched.', '只会搜寻菜名、主要材料和你的想法。'],
  openSite: ['Open the website', '打开网站'],
  yours: ['Yours', '你的'],
  theirs: ['Theirs', '他们的'],
  notWritten: ['Not written', '没写'],
  tryThis: ['Try this', '想试'],
  chosen: ['Chosen', '已选'],
  aiNote: ['Summarised by AI. Open the website to check.', 'AI 整理，请打开网站核对。'],
  newSearch: ['New search', '重新找'],
  seeDifference: ['See the difference', '看看有什么不同'],
  adapting: ['Writing your new version', '正在写新版本'],
  adaptTitle: ['Your recipe, with changes', '改过的版本'],
  adaptHint: ['Your original stays as it is.', '原来的食谱不会变。'],
  changed: ['Changed', '改了'],
  added: ['Added', '加了'],
  removed: ['Left out', '拿掉'],
  same: ['Same as before', '和原来一样'],
  saveVersion: ['Save as a new recipe', '存成新食谱'],

  // share
  shareTitle: ['Send it as a card', '做成卡片分享'],
  market: ['Market', '巴刹'],
  picnic: ['Picnic', '野餐'],
  night: ['Night', '夜市'],
  message: ['Add a message', '写一句话'],
  sendLink: ['Send recipe link', '发送食谱链接'],
  sendPicture: ['Send card as picture', '发送卡片图片'],
  shareHint: ['Anyone with the link can read this recipe. Her page photo and notes stay private.', '有链接的人都能看这份食谱。原稿照片和备注不会公开。'],
  isShared: ['This recipe has a public link.', '这份食谱已有公开链接。'],
  stopSharing: ['Stop sharing', '停止分享'],
  stopped: ['The link no longer works.', '链接已失效。'],
  sentTitle: ['Off it goes!', '送出去了！'],
  sharedWithYou: ['A recipe for you', '有人分享食谱给你'],
  from: ['From', '来自'],

  // friends
  friendsTitle: ['Friends’ kitchens', '亲友的厨房'],
  friendsHint: ['Friends can read every recipe in your book, and you can read theirs.', '亲友可以看你所有的食谱，你也可以看他们的。'],
  yourKitchen: ['Your kitchen', '你的厨房'],
  inviteCode: ['Invite code', '邀请码'],
  invite: ['Invite a friend', '邀请亲友'],
  renameKitchen: ['Change kitchen name', '改厨房名字'],
  haveCode: ['Got a code?', '有邀请码？'],
  codePlaceholder: ['Code', '6位邀请码'],
  join: ['Join', '加入'],
  joined: ['You’re connected!', '连上了！'],
  noFriends: ['No friends yet. Send your code to someone you swap recipes with.', '还没有亲友。把邀请码发给常交流食谱的人。'],
  noFriendRecipes: ['No recipes yet', '还没有食谱'],
  removeFriend: ['Remove', '移除'],
  removeFriendTitle: ['Remove this friend? You will stop seeing each other’s recipes, and your code will change.', '移除这位亲友？你们将看不到对方的食谱，邀请码也会更换。'],

  // settings
  settings: ['Settings', '设定'],
  kitchenName: ['Kitchen name', '厨房名字'],
  kitchenNameHint: ['Friends see this name.', '亲友会看到这个名字。'],
  saveName: ['Save', '保存'],
  language: ['Language', '语言'],
  langBoth: ['Both', '双语'],
  langEn: ['English', 'English'],
  langZh: ['中文', '中文'],
  soundSection: ['Sound', '声音'],
  sounds: ['App sounds', '按钮声音'],
  volume: ['Volume', '音量'],
  soft: ['Soft', '小'],
  medium: ['Medium', '中'],
  loud: ['Loud', '大'],
  vibrate: ['Vibrate on tap', '按下时震动'],
  speak: ['Read answers aloud', '自动读出答案'],
  cooking: ['Cooking', '煮食'],
  awake: ['Keep screen on', '保持屏幕亮着'],
  privacy: ['Privacy', '隐私'],
  privacyText: [
    'Your recipes are visible to you and your friends. A recipe becomes public only if you send its link. Your book is tied to this phone: uninstalling the app can lose access to it.',
    '只有你和亲友看得到你的食谱。发送链接后，有链接的人才看得到那一份。食谱和这台手机绑定，删除应用后可能无法找回。',
  ],

  // errors
  errorGeneric: ['Something went wrong. Please try again.', '出了点问题，请再试一次。'],
  errorNetwork: ['Can’t connect. Check the internet and try again.', '连不上，请检查网络再试。'],
  errorMic: ['Please allow the microphone to record.', '请允许使用麦克风。'],

  // browser prototype
  demoBanner: ['Prototype with sample recipes. Nothing is saved.', '样本原型，不会保存。'],
  demoBack: ['Back to the project page and Android app', '回到项目页面'],
  demoAskHint: ['Tap the mic for a sample question, or type one about steamed egg, kari ayam or dhal.', '点麦克风听样本问题，或打字问蒸水蛋、kari ayam 或 dhal。'],
  demoAsk: ['Hear a sample question', '听样本问题'],
  demoScanHint: ['The prototype reads this sample page. The Android app uses your camera.', '原型只读这张样本，安卓应用会用你的相机。'],
  demoScan: ['Scan the sample page', '拍样本'],
  demoAnswer: ['Use a sample voice answer', '用样本语音回答'],
  demoScout: ['The prototype shows a saved web search from 7 December 2026. The Android app searches live.', '原型显示 2026年12月7日 的搜寻结果，安卓应用会即时搜寻。'],
  demoShare: ['In the Android app, this opens WhatsApp and your other apps.', '在安卓应用里，这会打开 WhatsApp 等应用。'],
  demoFriend: ['Sample friend', '样本亲友'],
} as const satisfies Record<string, readonly [string, string]>;

export type TextKey = keyof typeof text;

function show([en, zh]: readonly [string, string]): string {
  const { lang } = getSettings();
  if (lang === 'en' || en === zh) return en;
  if (lang === 'zh') return zh;
  return en.length > 16 ? `${en}\n${zh}` : `${en} ${zh}`;
}

export const s = new Proxy({} as Record<TextKey, string>, { get: (_, key) => (key in text ? show(text[key as TextKey]) : undefined) });

/** Both languages separately, for stacked labels. The second is empty when one language is chosen. */
export function pair(key: TextKey): [string, string] {
  const [en, zh] = text[key];
  const { lang } = getSettings();
  return lang === 'en' ? [en, ''] : lang === 'zh' ? [zh, ''] : [en, zh];
}

export const counts = {
  page: (i: number, st: number) => show([`${i} ${i === 1 ? 'ingredient' : 'ingredients'}, ${st} ${st === 1 ? 'step' : 'steps'}`, `${i} 样材料，${st} 个步骤`]),
  tryChanges: (n: number) => show([`Try ${n} ${n === 1 ? 'change' : 'changes'}`, `试 ${n} 个改变`]),
};

export const inviteMessage = (code: string, url: string) =>
  `Swap recipes with me in Mak's Buku. My code is ${code}.\n来和我交流食谱，邀请码是 ${code}。\n${url}`;
export const shareMessage = (title: string, message: string, url: string) => `${title}\n${message ? `${message}\n` : ''}${url}`;

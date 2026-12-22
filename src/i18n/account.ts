/**
 * 7-Language Dictionary for `/account`, `/profiles`, and `ProfileForm`.
 */
import type { GameLangId } from '@/game/data/lexicon';

export interface AccountCopy {
  accountTitle: string;
  accountSubtitle: string;
  anonCodeLabel: string;
  syncSynced: string;
  syncSyncing: string;
  syncLocalOnly: string;
  visibilityPublic: string;
  visibilityAnonymous: string;
  facultyBadge: (faculty: string) => string;
  targetLevelBadge: (level: string) => string;
  deleteTokenTitle: string;
  deleteTokenBody: (tokenPreview: string) => string;
  deleteTokenInitializing: string;
  editBtn: string;
  syncNowBtn: string;
  deleteDataBtn: string;
  deleteConfirm: string;
  viewProfilesLink: string;
  // ProfileForm
  formDisplayName: string;
  formFaculty: string;
  formFacultyPlaceholder: string;
  formLevel: string;
  formLevelPlaceholder: string;
  formVisibilityLegend: string;
  formVisibilityPublic: string;
  formVisibilityAnonymous: string;
  formConsent: string;
  formSaveChanges: string;
  formCreateProfile: string;
  formCancel: string;
  errNameMin: string;
  errNameMax: string;
  errFaculty: string;
  errLevel: string;
  errConsent: string;
  // Profiles directory
  profilesTitle: string;
  profilesSubtitle: string;
  searchLabel: string;
  filterFacultyLabel: string;
  filterLevelLabel: string;
  filterAll: string;
  matchingCount: (count: number) => string;
  sourceD1: string;
  sourceLoading: string;
  sourceLocal: string;
  refreshBtn: string;
  createProfileLink: string;
  emptyFilter: string;
  youBadge: string;
  figurinesCount: (count: number) => string;
  bestScoreLabel: (score: number) => string;
}

const EN: AccountCopy = {
  accountTitle: 'Learner Account',
  accountSubtitle:
    'Save personal progress on this device and sync across devices via Cloudflare D1 (opt-in anonymous or public).',
  anonCodeLabel: 'Anonymous ID:',
  syncSynced: 'Synced via Cloudflare D1',
  syncSyncing: 'Syncing to D1...',
  syncLocalOnly: 'Saved locally (not yet synced to D1)',
  visibilityPublic: 'Public',
  visibilityAnonymous: 'Anonymous',
  facultyBadge: (f) => `Faculty ${f}`,
  targetLevelBadge: (l) => `Target ${l}`,
  deleteTokenTitle: 'Data control with a private Delete Token',
  deleteTokenBody: (preview) =>
    `This device holds your private delete key (${preview}) so only you can erase your profile from both this browser and Cloudflare D1.`,
  deleteTokenInitializing: 'initializing',
  editBtn: 'Edit',
  syncNowBtn: 'Sync to D1',
  deleteDataBtn: 'Delete my data',
  deleteConfirm: 'Delete all profile data on this device and on Cloudflare D1?',
  viewProfilesLink: 'Browse Profiles →',
  formDisplayName: 'Display name',
  formFaculty: 'Faculty',
  formFacultyPlaceholder: 'Choose faculty…',
  formLevel: 'Target level (CEFR)',
  formLevelPlaceholder: 'Choose level…',
  formVisibilityLegend: 'Visibility on Profiles page',
  formVisibilityPublic: 'Show display name publicly',
  formVisibilityAnonymous: 'Anonymous (show SV-XXXX code only)',
  formConsent:
    'I agree to store this profile on this device (display name is shown only when Public is selected; delete anytime).',
  formSaveChanges: 'Save changes',
  formCreateProfile: 'Create profile',
  formCancel: 'Cancel',
  errNameMin: 'Name must be at least 2 characters',
  errNameMax: 'Name can be at most 40 characters',
  errFaculty: 'Please select a faculty',
  errLevel: 'Please select a target level',
  errConsent: 'Please confirm consent to create a profile',
  profilesTitle: 'Find Profiles',
  profilesSubtitle:
    'Anonymous profiles only display their SV-XXXX code; names appear only when the owner selects Public.',
  searchLabel: 'Search name or code',
  filterFacultyLabel: 'Faculty',
  filterLevelLabel: 'Level',
  filterAll: 'All',
  matchingCount: (n) => `${n} matching profiles`,
  sourceD1: 'Synced via Cloudflare D1',
  sourceLoading: 'Loading D1 directory...',
  sourceLocal: 'Local mode',
  refreshBtn: 'Refresh',
  createProfileLink: '+ Create your profile',
  emptyFilter: 'No profiles match the current filters.',
  youBadge: 'You',
  figurinesCount: (n) => `${n} Tò He figurines`,
  bestScoreLabel: (s) => `Best ${s} pts`,
};

const KR: AccountCopy = {
  accountTitle: '학습자 계정',
  accountSubtitle:
    '기기에 학습 기록을 저장하고 Cloudflare D1으로 여러 기기 간 동기화하세요 (익명 또는 공개 선택).',
  anonCodeLabel: '익명 코드:',
  syncSynced: 'Cloudflare D1 동기화 완료',
  syncSyncing: 'D1 동기화 중...',
  syncLocalOnly: '로컬 저장됨 (D1 미동기화)',
  visibilityPublic: '공개',
  visibilityAnonymous: '익명',
  facultyBadge: (f) => `${f} 학부`,
  targetLevelBadge: (l) => `목표 ${l}`,
  deleteTokenTitle: '보안 Delete Token으로 데이터 직접 제어',
  deleteTokenBody: (preview) =>
    `이 기기에 전용 삭제 키(${preview})가 보관되어 있어 본인만 브라우저와 Cloudflare D1에서 프로필을 삭제할 수 있습니다.`,
  deleteTokenInitializing: '생성 중',
  editBtn: '편집',
  syncNowBtn: 'D1 동기화',
  deleteDataBtn: '내 데이터 삭제',
  deleteConfirm: '이 기기와 Cloudflare D1의 모든 프로필 데이터를 삭제할까요?',
  viewProfilesLink: '프로필 목록 보기 →',
  formDisplayName: '표시 이름',
  formFaculty: '학부',
  formFacultyPlaceholder: '학부 선택…',
  formLevel: '목표 레벨 (CEFR)',
  formLevelPlaceholder: '레벨 선택…',
  formVisibilityLegend: '프로필 페이지 표시 방식',
  formVisibilityPublic: '이름 공개',
  formVisibilityAnonymous: '익명 (SV-XXXX 코드만 표시)',
  formConsent:
    '이 기기에 프로필을 저장하는 데 동의합니다 (공개 선택 시에만 이름 표시, 언제든 삭제 가능).',
  formSaveChanges: '변경사항 저장',
  formCreateProfile: '프로필 만들기',
  formCancel: '취소',
  errNameMin: '이름은 2자 이상이어야 합니다',
  errNameMax: '이름은 최대 40자까지 가능합니다',
  errFaculty: '학부를 선택해주세요',
  errLevel: '목표 레벨을 선택해주세요',
  errConsent: '프로필 생성에 동의해주세요',
  profilesTitle: '프로필 찾기',
  profilesSubtitle:
    '익명 프로필은 SV-XXXX 코드만 표시되며, 공개 설정 시에만 이름이 노출됩니다.',
  searchLabel: '이름 또는 코드 검색',
  filterFacultyLabel: '학부',
  filterLevelLabel: '레벨',
  filterAll: '전체',
  matchingCount: (n) => `일치하는 프로필 ${n}개`,
  sourceD1: 'Cloudflare D1 동기화',
  sourceLoading: 'D1 목록 불러오는 중...',
  sourceLocal: '로컬 모드',
  refreshBtn: '새로고침',
  createProfileLink: '+ 내 프로필 만들기',
  emptyFilter: '현재 필터와 일치하는 프로필이 없습니다.',
  youBadge: '나',
  figurinesCount: (n) => `Tò He ${n}개`,
  bestScoreLabel: (s) => `최고 ${s}점`,
};

const JP: AccountCopy = {
  accountTitle: '学習者アカウント',
  accountSubtitle:
    '端末に進捗を保存し、Cloudflare D1経由で複数端末と同期します（匿名または公開を選択可能）。',
  anonCodeLabel: '匿名コード:',
  syncSynced: 'Cloudflare D1 同期済み',
  syncSyncing: 'D1 と同期中...',
  syncLocalOnly: 'ローカル保存のみ（D1未同期）',
  visibilityPublic: '公開',
  visibilityAnonymous: '匿名',
  facultyBadge: (f) => `${f} 学部`,
  targetLevelBadge: (l) => `目標 ${l}`,
  deleteTokenTitle: '安全な Delete Token によるデータ管理',
  deleteTokenBody: (preview) =>
    `この端末が専用の削除キー（${preview}）を保持しているため、ご本人のみがブラウザと Cloudflare D1 からプロフィールを削除できます。`,
  deleteTokenInitializing: '初期化中',
  editBtn: '編集',
  syncNowBtn: 'D1 に同期',
  deleteDataBtn: 'データを削除',
  deleteConfirm: 'この端末と Cloudflare D1 上のプロフィールデータをすべて削除しますか？',
  viewProfilesLink: 'プロフィール一覧へ →',
  formDisplayName: '表示名',
  formFaculty: '学部',
  formFacultyPlaceholder: '学部を選択…',
  formLevel: '目標レベル (CEFR)',
  formLevelPlaceholder: 'レベルを選択…',
  formVisibilityLegend: 'プロフィール一覧での表示',
  formVisibilityPublic: '表示名を公開する',
  formVisibilityAnonymous: '匿名（SV-XXXX コードのみ表示）',
  formConsent:
    'この端末にプロフィールを保存することに同意します（公開選択時のみ名前を表示、いつでも削除可能）。',
  formSaveChanges: '変更を保存',
  formCreateProfile: 'プロフィール作成',
  formCancel: 'キャンセル',
  errNameMin: '名前は2文字以上で入力してください',
  errNameMax: '名前は40文字以内で入力してください',
  errFaculty: '学部を選択してください',
  errLevel: '目標レベルを選択してください',
  errConsent: 'プロフィール作成には同意が必要です',
  profilesTitle: 'プロフィール検索',
  profilesSubtitle:
    '匿名プロフィールは SV-XXXX コードのみ表示され、公開設定の場合のみ名前が表示されます。',
  searchLabel: '名前またはコードで検索',
  filterFacultyLabel: '学部',
  filterLevelLabel: 'レベル',
  filterAll: 'すべて',
  matchingCount: (n) => `${n} 件のプロフィール`,
  sourceD1: 'Cloudflare D1 同期',
  sourceLoading: 'D1 一覧を読み込み中...',
  sourceLocal: 'ローカルモード',
  refreshBtn: '更新',
  createProfileLink: '+ プロフィールを作成',
  emptyFilter: '現在のフィルターに一致するプロフィールはありません。',
  youBadge: 'あなた',
  figurinesCount: (n) => `Tò He ${n}体`,
  bestScoreLabel: (s) => `最高 ${s}点`,
};

const FR: AccountCopy = {
  accountTitle: 'Compte Apprenant',
  accountSubtitle:
    'Enregistrez votre progression sur cet appareil et synchronisez via Cloudflare D1 (anonyme ou public).',
  anonCodeLabel: 'Code anonyme :',
  syncSynced: 'Synchronisé via Cloudflare D1',
  syncSyncing: 'Synchronisation D1...',
  syncLocalOnly: 'Enregistré localement (non synchronisé D1)',
  visibilityPublic: 'Public',
  visibilityAnonymous: 'Anonyme',
  facultyBadge: (f) => `Faculté ${f}`,
  targetLevelBadge: (l) => `Objectif ${l}`,
  deleteTokenTitle: 'Contrôle des données par jeton de suppression',
  deleteTokenBody: (preview) =>
    `Cet appareil conserve votre clé privée (${preview}) afin que vous seul puissiez supprimer votre profil du navigateur et de Cloudflare D1.`,
  deleteTokenInitializing: 'initialisation',
  editBtn: 'Modifier',
  syncNowBtn: 'Synchroniser D1',
  deleteDataBtn: 'Supprimer mes données',
  deleteConfirm: 'Supprimer toutes les données du profil sur cet appareil et sur Cloudflare D1 ?',
  viewProfilesLink: 'Voir les Profils →',
  formDisplayName: 'Nom affiché',
  formFaculty: 'Faculté',
  formFacultyPlaceholder: 'Choisir une faculté…',
  formLevel: 'Niveau visé (CECR)',
  formLevelPlaceholder: 'Choisir un niveau…',
  formVisibilityLegend: 'Visibilité sur la page Profils',
  formVisibilityPublic: 'Afficher mon nom publiquement',
  formVisibilityAnonymous: 'Anonyme (afficher uniquement SV-XXXX)',
  formConsent:
    'J’accepte de conserver ce profil sur cet appareil (nom visible uniquement en mode Public ; supprimable à tout moment).',
  formSaveChanges: 'Enregistrer',
  formCreateProfile: 'Créer le profil',
  formCancel: 'Annuler',
  errNameMin: 'Le nom doit contenir au moins 2 caractères',
  errNameMax: 'Le nom ne doit pas dépasser 40 caractères',
  errFaculty: 'Veuillez choisir une faculté',
  errLevel: 'Veuillez choisir un niveau',
  errConsent: 'Veuillez confirmer votre consentement',
  profilesTitle: 'Rechercher des Profils',
  profilesSubtitle:
    'Les profils anonymes n’affichent que le code SV-XXXX ; le nom n’apparaît qu’en mode Public.',
  searchLabel: 'Rechercher un nom ou un code',
  filterFacultyLabel: 'Faculté',
  filterLevelLabel: 'Niveau',
  filterAll: 'Tous',
  matchingCount: (n) => `${n} profils correspondants`,
  sourceD1: 'Synchronisé via Cloudflare D1',
  sourceLoading: 'Chargement de la liste D1...',
  sourceLocal: 'Mode local',
  refreshBtn: 'Actualiser',
  createProfileLink: '+ Créer votre profil',
  emptyFilter: 'Aucun profil ne correspond aux filtres actuels.',
  youBadge: 'Vous',
  figurinesCount: (n) => `${n} figurines Tò He`,
  bestScoreLabel: (s) => `Record ${s} pts`,
};

const CN: AccountCopy = {
  accountTitle: '学习者账户',
  accountSubtitle:
    '在本设备保存学习进度，并可通过 Cloudflare D1 跨设备同步（可选匿名或公开）。',
  anonCodeLabel: '匿名编号：',
  syncSynced: '已跨设备同步 D1',
  syncSyncing: '正在同步 D1...',
  syncLocalOnly: '仅本地保存（尚未同步 D1）',
  visibilityPublic: '公开',
  visibilityAnonymous: '匿名',
  facultyBadge: (f) => `${f} 学院`,
  targetLevelBadge: (l) => `目标 ${l}`,
  deleteTokenTitle: '通过安全删除令牌掌控数据',
  deleteTokenBody: (preview) =>
    `本设备保存专属删除密钥（${preview}），仅你本人可从浏览器和 Cloudflare D1 中删除档案。`,
  deleteTokenInitializing: '初始化中',
  editBtn: '编辑',
  syncNowBtn: '同步到 D1',
  deleteDataBtn: '删除我的数据',
  deleteConfirm: '确定删除本设备及 Cloudflare D1 上的全部档案数据吗？',
  viewProfilesLink: '浏览档案页 →',
  formDisplayName: '显示名称',
  formFaculty: '学院',
  formFacultyPlaceholder: '选择学院…',
  formLevel: '目标等级 (CEFR)',
  formLevelPlaceholder: '选择等级…',
  formVisibilityLegend: '在档案页的展示方式',
  formVisibilityPublic: '公开显示名称',
  formVisibilityAnonymous: '匿名（仅显示 SV-XXXX 编号）',
  formConsent:
    '我同意在本设备保存此档案（仅在选择公开时展示名称，可随时删除）。',
  formSaveChanges: '保存更改',
  formCreateProfile: '创建档案',
  formCancel: '取消',
  errNameMin: '名称至少需要 2 个字符',
  errNameMax: '名称最多 40 个字符',
  errFaculty: '请选择学院',
  errLevel: '请选择目标等级',
  errConsent: '请勾选同意后再创建档案',
  profilesTitle: '查找学习者档案',
  profilesSubtitle:
    '匿名档案仅显示 SV-XXXX 编号；仅在账户所有者选择公开时显示姓名。',
  searchLabel: '搜索名称或编号',
  filterFacultyLabel: '学院',
  filterLevelLabel: '等级',
  filterAll: '全部',
  matchingCount: (n) => `${n} 个匹配档案`,
  sourceD1: '已同步 Cloudflare D1',
  sourceLoading: '正在加载 D1 列表...',
  sourceLocal: '本地模式',
  refreshBtn: '刷新',
  createProfileLink: '+ 创建你的档案',
  emptyFilter: '没有符合当前筛选条件的档案。',
  youBadge: '你',
  figurinesCount: (n) => `${n} 件 Tò He 作品`,
  bestScoreLabel: (s) => `最高 ${s} 分`,
};

const RU: AccountCopy = {
  accountTitle: 'Аккаунт учащегося',
  accountSubtitle:
    'Сохраняйте личный прогресс на устройстве и синхронизируйте между устройствами через Cloudflare D1 (анонимно или публично).',
  anonCodeLabel: 'Анонимный код:',
  syncSynced: 'Синхронизировано с D1',
  syncSyncing: 'Синхронизация с D1...',
  syncLocalOnly: 'Локально (не синхронизировано с D1)',
  visibilityPublic: 'Публичный',
  visibilityAnonymous: 'Анонимный',
  facultyBadge: (f) => `Факультет ${f}`,
  targetLevelBadge: (l) => `Цель ${l}`,
  deleteTokenTitle: 'Контроль данных с приватным Delete Token',
  deleteTokenBody: (preview) =>
    `На устройстве хранится ваш ключ удаления (${preview}), поэтому только вы можете удалить профиль из браузера и Cloudflare D1.`,
  deleteTokenInitializing: 'инициализация',
  editBtn: 'Изменить',
  syncNowBtn: 'Синхронизировать D1',
  deleteDataBtn: 'Удалить мои данные',
  deleteConfirm: 'Удалить все данные профиля на этом устройстве и в Cloudflare D1?',
  viewProfilesLink: 'К списку профилей →',
  formDisplayName: 'Отображаемое имя',
  formFaculty: 'Факультет',
  formFacultyPlaceholder: 'Выберите факультет…',
  formLevel: 'Целевой уровень (CEFR)',
  formLevelPlaceholder: 'Выберите уровень…',
  formVisibilityLegend: 'Отображение на странице профилей',
  formVisibilityPublic: 'Показывать имя публично',
  formVisibilityAnonymous: 'Анонимно (только код SV-XXXX)',
  formConsent:
    'Я согласен сохранить профиль на этом устройстве (имя видно только в публичном режиме; удалить можно в любой момент).',
  formSaveChanges: 'Сохранить',
  formCreateProfile: 'Создать профиль',
  formCancel: 'Отмена',
  errNameMin: 'Имя должно содержать минимум 2 символа',
  errNameMax: 'Имя не должно превышать 40 символов',
  errFaculty: 'Выберите факультет',
  errLevel: 'Выберите целевой уровень',
  errConsent: 'Подтвердите согласие для создания профиля',
  profilesTitle: 'Поиск профилей',
  profilesSubtitle:
    'Анонимные профили показывают только код SV-XXXX; имя видно, только если включён публичный режим.',
  searchLabel: 'Поиск по имени или коду',
  filterFacultyLabel: 'Факультет',
  filterLevelLabel: 'Уровень',
  filterAll: 'Все',
  matchingCount: (n) => `Найдено профилей: ${n}`,
  sourceD1: 'Синхронизировано с D1',
  sourceLoading: 'Загрузка списка D1...',
  sourceLocal: 'Локальный режим',
  refreshBtn: 'Обновить',
  createProfileLink: '+ Создать профиль',
  emptyFilter: 'Нет профилей по текущему фильтру.',
  youBadge: 'Вы',
  figurinesCount: (n) => `Фигурок Tò He: ${n}`,
  bestScoreLabel: (s) => `Рекорд ${s} очк.`,
};

const VI: AccountCopy = {
  accountTitle: 'Tài khoản học viên',
  accountSubtitle:
    'Lưu tiến trình cá nhân trên thiết bị và đồng bộ xuyên thiết bị qua Cloudflare D1 (opt-in ẩn danh hoặc công khai).',
  anonCodeLabel: 'Mã ẩn danh:',
  syncSynced: 'Đồng bộ D1 liên thiết bị',
  syncSyncing: 'Đang đồng bộ D1...',
  syncLocalOnly: 'Lưu cục bộ (chưa đồng bộ D1)',
  visibilityPublic: 'Công khai',
  visibilityAnonymous: 'Ẩn danh',
  facultyBadge: (f) => `Khoa ${f}`,
  targetLevelBadge: (l) => `Mục tiêu ${l}`,
  deleteTokenTitle: 'Quyền kiểm soát dữ liệu với Delete Token bảo mật',
  deleteTokenBody: (preview) =>
    `Thiết bị của bạn giữ khóa xóa riêng (${preview}) để chỉ chính bạn mới có quyền xóa hồ sơ khỏi cả trình duyệt và Cloudflare D1.`,
  deleteTokenInitializing: 'đang khởi tạo',
  editBtn: 'Chỉnh sửa',
  syncNowBtn: 'Đồng bộ D1',
  deleteDataBtn: 'Xóa dữ liệu của tôi',
  deleteConfirm: 'Xóa toàn bộ dữ liệu hồ sơ trên thiết bị này và trên Cloudflare D1?',
  viewProfilesLink: 'Xem trang Hồ sơ →',
  formDisplayName: 'Tên hiển thị',
  formFaculty: 'Khoa',
  formFacultyPlaceholder: 'Chọn khoa…',
  formLevel: 'Trình độ mục tiêu (CEFR)',
  formLevelPlaceholder: 'Chọn trình độ…',
  formVisibilityLegend: 'Hiển thị trên trang Hồ sơ',
  formVisibilityPublic: 'Công khai tên',
  formVisibilityAnonymous: 'Ẩn danh (hiển thị mã SV-XXXX)',
  formConsent:
    'Tôi đồng ý lưu hồ sơ trên thiết bị này (chỉ hiện tên khi chọn Công khai; xóa bất cứ lúc nào).',
  formSaveChanges: 'Lưu thay đổi',
  formCreateProfile: 'Tạo hồ sơ',
  formCancel: 'Hủy',
  errNameMin: 'Tên cần ít nhất 2 ký tự',
  errNameMax: 'Tên tối đa 40 ký tự',
  errFaculty: 'Vui lòng chọn khoa',
  errLevel: 'Vui lòng chọn trình độ',
  errConsent: 'Bạn cần đồng ý để tạo hồ sơ',
  profilesTitle: 'Tìm hồ sơ',
  profilesSubtitle:
    'Hồ sơ ẩn danh chỉ hiển thị mã SV-XXXX; chỉ lộ tên khi chủ tài khoản bật Công khai.',
  searchLabel: 'Tìm tên hoặc mã',
  filterFacultyLabel: 'Khoa',
  filterLevelLabel: 'Trình độ',
  filterAll: 'Tất cả',
  matchingCount: (n) => `${n} hồ sơ phù hợp`,
  sourceD1: 'Đồng bộ D1 liên thiết bị',
  sourceLoading: 'Đang tải danh sách D1...',
  sourceLocal: 'Chế độ cục bộ',
  refreshBtn: 'Làm mới',
  createProfileLink: '+ Tạo hồ sơ của bạn',
  emptyFilter: 'Không có hồ sơ nào khớp bộ lọc hiện tại.',
  youBadge: 'Bạn',
  figurinesCount: (n) => `${n} tượng Tò He`,
  bestScoreLabel: (s) => `Kỷ lục ${s}đ`,
};

export const ACCOUNT_COPY: Record<GameLangId, AccountCopy> = {
  en: EN,
  kr: KR,
  jp: JP,
  fr: FR,
  cn: CN,
  ru: RU,
  vi: VI,
};

export function getAccountCopy(lang: GameLangId): AccountCopy {
  return ACCOUNT_COPY[lang] ?? EN;
}

// ═══════════════════════════════════════════════════════════════════
//  Campaign content: five linked cases. WHO did it is random every time,
//  so no story text may assume a particular killer.
//
//  Pictures live in public/assets/detective (sources: CREDITS.md there).
//  Replace a file with another one of the same name to change a face,
//  a room or an object. No code change is needed.
// ═══════════════════════════════════════════════════════════════════

/** Key into ICONS (icons.tsx). Kept as a string so this file has no UI. */
export type IconKey = string

export interface SuspectInfo { name: string; trait: string; face: string }
export interface ItemInfo { name: string; img: string }
export interface PlaceInfo { name: string; pano: string; spots: ItemInfo[] }
export interface MotiveInfo { name: string; icon: IconKey }

export interface Chapter {
  title: string
  place: string
  color: string
  victim: string
  intro: string
  /** What the detectives find after closing the case. */
  thread: string
  suspects: SuspectInfo[]
  places: PlaceInfo[]
  weapons: ItemInfo[]
  motives: MotiveInfo[]
}

const place = (name: string, pano: string, ...spots: [string, string][]): PlaceInfo =>
  ({ name, pano, spots: spots.map(([n, img]) => ({ name: n, img })) })

export const CAMPAIGN_TITLE = 'Hội Đồng Hồ Đứng'

export const CHAPTERS: Chapter[] = [
  // ── 1 ────────────────────────────────────────────────────────────
  {
    title: 'Đêm ở dinh thự Hoàng Lan',
    place: 'Dinh thự Hoàng Lan',
    color: '#2f8f7a',
    victim: 'Trịnh Khải, chủ nhà đấu giá',
    intro:
      'Tiệc mừng thọ vừa tàn thì đèn vụt tắt. Khi có điện trở lại, chủ nhà Trịnh Khải đã chết. '
      + 'Cổng khóa từ bên trong suốt đêm, nên hung thủ là một trong những người còn ở lại.',
    thread:
      'Trong túi áo nạn nhân có một chiếc đồng hồ quả quýt đứng ở 9 giờ 10. Nắp khắc chữ T. '
      + 'Hung thủ khai: một lá thư nặc danh đã kể hết bí mật của nạn nhân cho mình.',
    suspects: [
      { name: 'Quý ông Hải', trait: 'Nhà sưu tầm, nợ ngập đầu', face: 'c1-1' },
      { name: 'Bà quả phụ Mai', trait: 'Vừa mãn tang chồng', face: 'c1-2' },
      { name: 'Cô ca sĩ Lan', trait: 'Giọng ca của phòng trà Bạch Yến', face: 'c1-3' },
      { name: 'Thuyền trưởng Dũng', trait: 'Hai mươi năm lênh đênh trên biển', face: 'c1-4' },
      { name: 'Giáo sư Bách', trait: 'Chuyên gia chất độc cổ', face: 'c1-5' },
      { name: 'Quản gia Thành', trait: 'Biết mọi ngóc ngách trong nhà', face: 'c1-6' },
      { name: 'Tiểu thư Quyên', trait: 'Cháu gái được cưng chiều nhất', face: 'c1-7' },
      { name: 'Cô bếp Hạnh', trait: 'Nếm mọi món trước khi dọn lên', face: 'c1-8' },
    ],
    places: [
      place('Phòng đọc', 'reading_room', ['Bộ bách khoa', 'book_encyclopedia_set_01'], ['Đèn bàn', 'desk_lamp_arm_01'], ['Ghế bành', 'ArmChair_01'], ['Tủ ngăn kéo', 'vintage_wooden_drawer_01']),
      place('Hầm rượu', 'drachenfels_cellar', ['Rượu vang', 'wine_bottles_01'], ['Thùng rượu', 'wine_barrel_01'], ['Hòm gỗ', 'wooden_crate_01'], ['Đèn bão', 'Lantern_01']),
      place('Sân thượng', 'treetop_balcony', ['Bộ bàn ghế', 'outdoor_table_chair_set_01'], ['Chậu cây', 'potted_plant_04'], ['Bao thuốc lá', 'cigarette_pack'], ['Ống nhòm', 'binoculars']),
      place('Phòng tranh', 'artist_workshop', ['Bức tranh cổ', 'fancy_picture_frame_02'], ['Bình đồng cổ', 'brass_vase_02'], ['Hộp bút vẽ', 'stationery_supplies'], ['Khung ảnh', 'standing_picture_frame_01']),
      place('Nhà kính', 'abandoned_greenhouse', ['Bình tưới', 'watering_can_metal_01'], ['Bay xúc đất', 'trowel_01'], ['Chậu trầu bà', 'potted_plant_02'], ['Găng tay', 'garden_gloves_01']),
      place('Phòng khách', 'lythwood_lounge', ['Ghế sô pha', 'sofa_02'], ['Bàn cờ vua', 'chess_set'], ['Bộ ấm trà', 'tea_set_01'], ['Đồng hồ để bàn', 'mantel_clock_01']),
    ],
    weapons: [
      { name: 'Dao găm', img: 'ornate_medieval_dagger' },
      { name: 'Khẩu súng lục', img: 'service_pistol' },
      { name: 'Chân nến đồng', img: 'brass_candleholders' },
      { name: 'Thanh kiếm dài', img: 'antique_estoc' },
      { name: 'Bộ pha độc', img: 'chemistry_set' },
      { name: 'Tượng đầu ngựa', img: 'horse_head' },
    ],
    motives: [
      { name: 'Tranh thừa kế', icon: 'coins' },
      { name: 'Ghen tuông', icon: 'heartcrack' },
      { name: 'Trả thù', icon: 'swords' },
      { name: 'Che giấu bí mật', icon: 'eyeoff' },
      { name: 'Nợ nần', icon: 'banknote' },
      { name: 'Giữ danh dự', icon: 'shield' },
    ],
  },
  // ── 2 ────────────────────────────────────────────────────────────
  {
    title: 'Đêm không có chuyến tàu nào',
    place: 'Khách sạn Ga Cuối',
    color: '#c2702e',
    victim: 'Lương Đạt, kiểm toán viên',
    intro:
      'Nước lũ cuốn đường ray, cả đoàn khách mắc kẹt một đêm ở khách sạn trong nhà ga. '
      + 'Sáng ra, kiểm toán viên Lương Đạt đã chết, cặp tài liệu bị lục tung. Không ai có thể rời khỏi đây.',
    thread:
      'Lại một chiếc đồng hồ đứng, lần này lúc 9 giờ 20, khắc chữ L. Trong cặp tài liệu có tấm ảnh cũ chụp năm người '
      + 'đứng trước một tiệm đồng hồ. Trịnh Khải đứng đầu tiên. Và hung thủ, lần nữa, đã nhận được thư nặc danh.',
    suspects: [
      { name: 'Trưởng ga Phúc', trait: 'Giữ chìa khóa của mọi cánh cửa', face: 'c2-1' },
      { name: 'Bác sĩ Ngân', trait: 'Mang theo một chiếc vali khóa kín', face: 'c2-2' },
      { name: 'Nhà báo Kiệt', trait: 'Săn tin bằng mọi giá', face: 'c2-3' },
      { name: 'Ảo thuật gia Vân', trait: 'Tay nhanh hơn mắt', face: 'c2-4' },
      { name: 'Đầu bếp Quân', trait: 'Không cho ai bước vào bếp', face: 'c2-5' },
      { name: 'Bà Tư', trait: 'Đi tàu mỗi tuần, không ai biết vì sao', face: 'c2-6' },
      { name: 'Kỹ sư Lâm', trait: 'Biết rõ từng đường ống', face: 'c2-7' },
      { name: 'Cô giáo Thu', trait: 'Thuê phòng dưới một cái tên khác', face: 'c2-8' },
    ],
    places: [
      place('Sân ga', 'dresden_station_night', ['Vali cũ', 'vintage_suitcase'], ['Đồng hồ treo', 'wall_clock'], ['Điện thoại công cộng', 'korean_public_payphone_01'], ['Ghế băng', 'painted_wooden_bench']),
      place('Phòng hạng sang', 'hotel_room', ['Kính cận', 'round_spectacles'], ['Gối tựa', 'throw_pillows_01'], ['Điện thoại cổ', 'vintage_telephone_wall_clock'], ['Tủ đầu giường', 'ClassicNightstand_01']),
      place('Phòng nồi hơi', 'boiler_room', ['Hộp đồ nghề', 'metal_toolbox'], ['Đồng hồ đo điện', 'retro_multimeter'], ['Bình tra dầu', 'small_oil_can_01'], ['Đèn tường', 'industrial_wall_lamp']),
      place('Nhà ăn', 'warm_restaurant_night', ['Ly đồng', 'brass_goblets'], ['Bánh cà rốt', 'carrot_cake'], ['Ấm nước', 'vintage_electric_kettle'], ['Giỏ mây', 'wicker_basket_01']),
      place('Phòng bi-a', 'billiard_hall', ['Bia phi tiêu', 'dartboard'], ['Hộp thuốc lá', 'cigarette_case'], ['Ghế da', 'modern_arm_chair_01'], ['Bật lửa', 'vintage_lighter']),
      place('Kho hành lý', 'storeroom', ['Thùng giấy', 'cardboard_box_01'], ['Xe đẩy hàng', 'hand_truck'], ['Xấp bưu thiếp', 'postcard_set_01'], ['Máy ảnh', 'Camera_01']),
    ],
    weapons: [
      { name: 'Mỏ lết', img: 'adjustable_wrench' },
      { name: 'Xà beng', img: 'crowbar_01' },
      { name: 'Dao lọc cá', img: 'fish_knife' },
      { name: 'Nạng gỗ', img: 'vintage_crutches_01' },
      { name: 'Chai axit', img: 'drain_cleaner' },
      { name: 'Gậy bóng chày', img: 'baseball_bat' },
    ],
    motives: [
      { name: 'Bị tống tiền', icon: 'banknote' },
      { name: 'Tranh bản thảo', icon: 'scroll' },
      { name: 'Tình cũ', icon: 'heartcrack' },
      { name: 'Biển thủ công quỹ', icon: 'coins' },
      { name: 'Trả thù cho anh trai', icon: 'swords' },
      { name: 'Sợ bị nhận mặt', icon: 'eyeoff' },
    ],
  },
  // ── 3 ────────────────────────────────────────────────────────────
  {
    title: 'Hạ màn',
    place: 'Nhà hát Kim Phụng',
    color: '#a8324a',
    victim: 'Tạ Uyên, đạo diễn',
    intro:
      'Đêm công diễn cuối cùng, khán giả vỗ tay suốt năm phút vì tưởng cái chết trên sân khấu là một phần của vở kịch. '
      + 'Đạo diễn Tạ Uyên không đứng dậy nữa. Mọi người trong đoàn đều có lý do để ghét bà.',
    thread:
      'Đồng hồ thứ ba đứng ở 9 giờ 30, khắc chữ U. Trong phòng nạn nhân có một mẩu báo hai mươi năm trước: '
      + '"Thợ đồng hồ trẻ lĩnh án vì vụ cháy. Năm nhân chứng cùng khai một lời."',
    suspects: [
      { name: 'Kép chính Long', trait: 'Ngôi sao đang xuống dốc', face: 'c3-1' },
      { name: 'Đào nương Tuyết', trait: 'Vừa bị cắt vai', face: 'c3-2' },
      { name: 'Nhạc trưởng Ân', trait: 'Tai thính, tính nóng', face: 'c3-3' },
      { name: 'Họa sĩ phông Diễm', trait: 'Tay lúc nào cũng dính màu', face: 'c3-4' },
      { name: 'Người nhắc vở Tín', trait: 'Thuộc lòng lời của mọi người', face: 'c3-5' },
      { name: 'Nhà tài trợ Cúc', trait: 'Người trả tiền cho tất cả', face: 'c3-6' },
      { name: 'Diễn viên múa Oanh', trait: 'Tập một mình đến khuya', face: 'c3-7' },
      { name: 'Biên kịch Trác', trait: 'Kết vở nào cũng có người chết', face: 'c3-8' },
    ],
    places: [
      place('Sân khấu', 'theater_01', ['Đèn sân khấu', 'flood_lights'], ['Loa cầm tay', 'Megaphone_01'], ['Tượng đạo cụ', 'gothic_statue'], ['Ngai gỗ', 'WoodenChair_01']),
      place('Phòng phục trang', 'decor_shop', ['Gương lớn', 'ornate_mirror_01'], ['Ghế làm tóc', 'BarberShopChair_01'], ['Bình hoa sứ', 'antique_ceramic_vase_01'], ['Giỏ trang phục', 'wicker_basket_02']),
      place('Khán phòng', 'music_hall_01', ['Đàn ukulele', 'Ukulele_01'], ['Máy cát-xét', 'portable_cassette_player'], ['Đèn chùm', 'Chandelier_02'], ['Bảng lịch diễn', 'standing_chalkboard_01']),
      place('Kho đạo cụ', 'gear_store', ['Rương kho báu', 'treasure_chest'], ['Đầu sư tử', 'lion_head'], ['Đầu bò tót', 'bull_head'], ['Đại bác giả', 'cannon_01']),
      place('Sảnh bán vé', 'cinema_lobby', ['Máy tính tiền', 'CashRegister_01'], ['Bìa kẹp giấy', 'clipboard'], ['Chuông báo cháy', 'fire_alarm'], ['Ghế nhung xanh', 'GreenChair_01']),
      place('Phòng chiếu phim', 'cinema_hall', ['Máy chiếu phim', 'filmstrip_projector_8mm'], ['Máy quay cổ', 'vintage_video_camera'], ['Thang sắt', 'ladder_sectioned_01'], ['Bình giữ nhiệt', 'modified_thermos']),
    ],
    weapons: [
      { name: 'Kiếm katana', img: 'antique_katana_01' },
      { name: 'Kiếm cong', img: 'wooden_handle_saber' },
      { name: 'Chùy gai', img: 'ornate_medieval_mace' },
      { name: 'Búa chiến', img: 'ornate_war_hammer' },
      { name: 'Súng trường', img: 'bolt_action_rifle_7_62' },
      { name: 'Khiên sắt', img: 'kite_shield' },
    ],
    motives: [
      { name: 'Bị cướp vai', icon: 'drama' },
      { name: 'Đạo nhạc', icon: 'music' },
      { name: 'Phụ tình', icon: 'heartcrack' },
      { name: 'Quỵt thù lao', icon: 'banknote' },
      { name: 'Đe dọa thanh danh', icon: 'shield' },
      { name: 'Trả mối thù cũ', icon: 'swords' },
    ],
  },
  // ── 4 ────────────────────────────────────────────────────────────
  {
    title: 'Ngọn hải đăng số bảy',
    place: 'Đảo Hòn Khói',
    color: '#2b6fa8',
    victim: 'Nghiêm Hòa, người gác đèn',
    intro:
      'Bão cắt đảo khỏi đất liền suốt ba ngày. Đêm thứ hai, ngọn hải đăng tắt lần đầu tiên trong hai mươi năm. '
      + 'Người gác đèn Nghiêm Hòa nằm chết, và không con thuyền nào rời đảo.',
    thread:
      'Đồng hồ thứ tư đứng ở 9 giờ 40, khắc chữ N. Nhật ký của nạn nhân viết: "Bốn người chúng tôi đã khai dối. '
      + 'Người thứ năm viết sẵn lời khai cho cả bọn. Giờ hắn dùng những lá thư để giết từng người một."',
    suspects: [
      { name: 'Ngư dân Sáu', trait: 'Thuộc từng rạn đá quanh đảo', face: 'c4-1' },
      { name: 'Nhà điểu học Thi', trait: 'Ở đảo ba tháng, chưa ghi chép gì', face: 'c4-2' },
      { name: 'Thanh tra cảng Vĩnh', trait: 'Đến kiểm tra đúng hôm bão', face: 'c4-3' },
      { name: 'Chủ quán Hường', trait: 'Biết hết chuyện của cả đảo', face: 'c4-4' },
      { name: 'Thợ lặn Khoa', trait: 'Tìm một con tàu đắm', face: 'c4-5' },
      { name: 'Nữ tu Diệu', trait: 'Đến đảo để quên một chuyện cũ', face: 'c4-6' },
      { name: 'Ông đồ Khiêm', trait: 'Viết thư thuê cho dân chài', face: 'c4-7' },
      { name: 'Cô hàng xén Nụ', trait: 'Bán cả những thứ không bày ra', face: 'c4-8' },
    ],
    places: [
      place('Phòng đèn', 'lighthouse_interior', ['Bóng đèn', 'lightbulb_01'], ['Ống nhòm', 'vintage_binocular'], ['Sổ trực', 'binder_notebook'], ['Hộp cầu dao', 'power_box_01']),
      place('Cầu cảng', 'simons_town_harbour', ['Phao cứu sinh', 'lifebuoy'], ['Phao tiêu', 'ocean_buoy'], ['Ủng cao su', 'rubber_boots'], ['Áo phao', 'life_jacket']),
      place('Kho dầu', 'pump_house', ['Can xăng', 'metal_jerrycan'], ['Thùng dầu', 'oil_tin'], ['Máy phát điện', 'portable_generator'], ['Thùng phuy', 'Barrel_01']),
      place('Quán rượu', 'cowboy_town_saloon', ['Ghế quầy bar', 'bar_chair_round_01'], ['Bàn cờ gỗ', 'sungka_board_02'], ['Máy bộ đàm', 'vintage_radio_transceiver'], ['Bình sứ', 'jug_01']),
      place('Nhà nguyện', 'small_cathedral', ['Chân nến gỗ', 'wooden_candlestick'], ['Kinh sách', 'decorative_book_set_01'], ['Bình đồng', 'brass_vase_03'], ['Ảnh thờ', 'hanging_picture_frame_03']),
      place('Hang biển', 'small_cave', ['Vỏ ốc', 'lambis_shell'], ['Hòm quân dụng', 'wooden_military_crate'], ['Đèn rọi', 'portable_searchlight'], ['La bàn', 'seadogs_compass']),
    ],
    weapons: [
      { name: 'Rìu', img: 'hatchet' },
      { name: 'Dao rựa', img: 'machete' },
      { name: 'Cuốc chim', img: 'picke_dirty_01' },
      { name: 'Búa tạ', img: 'sledgehammer_01' },
      { name: 'Kìm cộng lực', img: 'bolt_cutters_01' },
      { name: 'Tượng cá mập', img: 'bronze_shark_statue' },
    ],
    motives: [
      { name: 'Kho báu tàu đắm', icon: 'gem' },
      { name: 'Buôn lậu', icon: 'package' },
      { name: 'Vụ đắm tàu năm xưa', icon: 'ship' },
      { name: 'Bị từ hôn', icon: 'heartcrack' },
      { name: 'Tranh đất', icon: 'map' },
      { name: 'Bịt đầu mối', icon: 'eyeoff' },
    ],
  },
  // ── 5 ────────────────────────────────────────────────────────────
  {
    title: 'Chiếc đồng hồ cuối cùng',
    place: 'Bảo tàng Thời Gian',
    color: '#7a4bb0',
    victim: 'Ông Hồi, thợ đồng hồ già',
    intro:
      'Địa chỉ trên những lá thư nặc danh dẫn đến Bảo tàng Thời Gian. Hai bạn đến trễ một giờ: '
      + 'người thợ đồng hồ già đã chết giữa hàng trăm chiếc đồng hồ, tất cả cùng đứng lại ở 9 giờ 50.',
    thread:
      'Chữ cái cuối cùng: H. Ông Hồi chính là người thứ năm, kẻ đã viết lời khai dối và cũng là kẻ gửi những lá thư. '
      + 'Ông xúi người khác ra tay thay mình, cho đến khi một người nhận thư tìm ra ông trước. '
      + 'Người thợ trẻ bị oan năm xưa đã được minh oan. Hồ sơ Hội Đồng Hồ Đứng khép lại.',
    suspects: [
      { name: 'Giám tuyển Yên', trait: 'Người giữ chìa khóa bảo tàng', face: 'c5-1' },
      { name: 'Luật sư Trọng', trait: 'Từng bào chữa trong vụ cháy', face: 'c5-2' },
      { name: 'Thợ khóa Bình', trait: 'Mở được mọi thứ có ổ', face: 'c5-3' },
      { name: 'Nghệ sĩ kính Hạ', trait: 'Bán tác phẩm giả cho nhà giàu', face: 'c5-4' },
      { name: 'Cựu cảnh sát Sơn', trait: 'Người khép vụ án hai mươi năm trước', face: 'c5-5' },
      { name: 'Cô học việc Nhi', trait: 'Con gái của người bị oan', face: 'c5-6' },
      { name: 'Phu nhân Diệp', trait: 'Vợ góa của một nhân chứng', face: 'c5-7' },
      { name: 'Bảo vệ Cường', trait: 'Ngủ gật đúng đêm xảy ra án', face: 'c5-8' },
    ],
    places: [
      place('Gian đồng hồ', 'museum_of_ethnography', ['Đồng hồ tủ', 'vintage_grandfather_clock_01'], ['Đồng hồ báo thức', 'alarm_clock_01'], ['Đồng hồ quả quýt', 'vintage_pocket_watch'], ['Tủ kính', 'vintage_cabinet_01']),
      place('Xưởng sửa', 'carpentry_shop_01', ['Ê tô', 'bench_vice_01'], ['Máy khoan bàn', 'drill_press_01'], ['Bào gỗ', 'hand_plane_no4'], ['Đèn thợ', 'industrial_pipe_lamp']),
      place('Tháp chuông', 'bell_tower', ['Thang gỗ', 'wooden_ladder'], ['Xô gỗ', 'wooden_bucket_01'], ['Đèn lồng gỗ', 'wooden_lantern_01'], ['Bẫy chuột', 'mousetrap']),
      place('Phòng giám định', 'vintage_measuring_lab', ['Kính hiển vi', 'vintage_microscope'], ['Tập giấy ghi', 'office_notepads'], ['Cái dập ghim', 'vintage_stapler'], ['Máy đo sóng', 'vintage_spacecraft_instrument']),
      place('Vườn hồng', 'symmetrical_garden', ['Tượng chú lùn', 'garden_gnome'], ['Chậu đất nung', 'planter_pot_clay'], ['Cuộn ống nước', 'garden_hose_wall_mounted_01'], ['Tượng mèo', 'concrete_cat_statue']),
      place('Tầng hầm', 'debris_basement_corridor', ['Tủ đồ nghề', 'metal_tool_chest'], ['Mặt nạ phòng độc', 'old_gas_mask'], ['Xe lăn', 'wheelchair_01'], ['Tủ nhiều ngăn', 'drawer_cabinet']),
    ],
    weapons: [
      { name: 'Búa thợ', img: 'cross_pein_hammer' },
      { name: 'Tua vít', img: 'flathead_screwdriver' },
      { name: 'Cưa gỗ', img: 'handsaw_wood' },
      { name: 'Khoan tay', img: 'vintage_hand_drill' },
      { name: 'Đèn khò', img: 'propane_torch' },
      { name: 'Tượng bán thân', img: 'marble_bust_01' },
    ],
    motives: [
      { name: 'Rửa oan cho cha', icon: 'scale' },
      { name: 'Che án cũ', icon: 'eyeoff' },
      { name: 'Tranh đồng hồ quý', icon: 'watch' },
      { name: 'Bị thư tống tiền', icon: 'mail' },
      { name: 'Lương tâm cắn rứt', icon: 'heartcrack' },
      { name: 'Món nợ cũ', icon: 'banknote' },
    ],
  },
]

export const DEFAULT_TIMES = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00']

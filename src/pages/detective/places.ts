// Where every object stands in its 360° photo, measured by hand on the pictures.
// Size on screen follows from the real size and the distance, so a pair of glasses
// is never as big as a sofa. Order: the same as `spots` in content.ts.

export interface Stand {
  /** Direction from the middle of the photo, in degrees; pitch is negative below the horizon. */
  yaw: number
  pitch: number
  /** Longest side, in metres. */
  size: number
  /** Distance from the visitor's eyes, in metres. */
  far: number
  /** Hangs on a wall: placed by its middle, without a shadow on the ground. */
  hung: boolean
}

const FLOOR = 1.55                                        // the camera's height above the floor
/** Stands on something `drop` metres below the eyes: the floor, or less for a table. */
const on = (yaw: number, pitch: number, size: number, drop = FLOOR): Stand =>
  ({ yaw, pitch, size, far: drop / Math.sin((-pitch * Math.PI) / 180), hung: false })
const wall = (yaw: number, pitch: number, size: number, far: number): Stand => ({ yaw, pitch, size, far, hung: true })

export const STANDS: Record<string, Stand[]> = {
  reading_room: [on(86, -43, 0.36, 1.1), on(-4, -27, 0.5, 0.9), on(-140, -33, 0.95), on(-62, -38, 0.8)],
  drachenfels_cellar: [on(8, -37, 0.36), on(-90, -26, 0.95), on(95, -28, 0.75), on(150, -36, 0.36)],
  treetop_balcony: [on(-62, -33, 1.4), on(-160, -31, 0.6), on(80, -53, 0.1, 0.6), on(20, -46, 0.18, 0.6)],
  artist_workshop: [on(-15, -39, 0.62), on(-8, -17, 0.5, 0.8), on(80, -22, 0.24, 0.8), on(55, -26, 0.26, 0.8)],
  abandoned_greenhouse: [on(12, -36, 0.42), on(-50, -42, 0.3), on(75, -23, 0.75), on(140, -42, 0.27)],
  lythwood_lounge: [on(12, -27, 1.9), on(156, -22, 0.4, 0.6), on(-55, -17, 0.42, 0.6), on(114, -17, 0.4, 1.1)],
  dresden_station_night: [on(5, -34, 0.7), wall(-29, 1, 0.6, 5), wall(83.5, -1, 0.65, 6.3), on(-40, -26, 1.3)],
  hotel_room: [on(124, -35, 0.2, 1), on(108, -33, 0.65, 1), wall(-36, 4, 0.36, 2.2), on(20, -41, 0.62)],
  boiler_room: [on(74, -33, 0.52), on(152, -27, 0.24, 1), on(-168, -30, 0.27, 1), wall(-134, -1, 0.36, 3.6)],
  warm_restaurant_night: [on(-163, -20, 0.24, 0.8), on(-22, -14, 0.34, 0.8), on(150, -10.5, 0.36, 0.8), on(58, -35, 0.5)],
  billiard_hall: [wall(108, 3, 0.45, 3.4), on(18, -15, 0.2, 0.7), on(-52, -35, 0.85), on(-140, -18, 0.13, 0.7)],
  storeroom: [on(4, -40, 0.5), on(108, -31, 1.15), wall(52, 8, 0.45, 3.2), on(-150, -19, 0.2, 0.6)],
  theater_01: [on(-94, -46, 0.8), on(0, -40, 0.32, 0.6), on(-86, -21, 1.6), on(92, -36, 1.2)],
  decor_shop: [wall(5, 4, 0.9, 3.2), on(38, -36, 1.2), on(-45, -23, 0.42, 1.1), on(148, -39, 0.5)],
  music_hall_01: [on(125, -37, 0.6, 1.1), on(-117, -39, 0.22, 1.1), wall(0, 21, 1.4, 6), on(0, -33, 1.1)],
  gear_store: [on(168, -42, 0.8), on(66, -28, 0.42, 0.65), on(-20, -45, 0.45), on(12, -47, 1.1)],
  cinema_lobby: [on(92, -20, 0.48, 1.1), on(-100, -21, 0.34, 1.1), wall(65, 3, 0.3, 4.2), on(20, -30, 0.95)],
  cinema_hall: [on(3, -42, 0.42), on(-73, -34, 0.34, 1.1), on(178, -15, 2.8), on(-117, -35, 0.3, 1.1)],
  lighthouse_interior: [on(-18, -58, 0.13, 0.95), on(27, -57, 0.2, 0.95), on(-146, -60, 0.4), wall(76, -50, 0.34, 1.5)],
  simons_town_harbour: [on(-50, -38, 0.72), on(170, -28, 1.3), on(12, -51, 0.42), on(-92, -36, 0.6)],
  pump_house: [on(36, -56, 0.46), on(72, -56, 0.27), on(160, -61, 0.62), on(-2, -52, 0.88)],
  cowboy_town_saloon: [on(77, -33, 0.8), on(-52, -23, 0.6, 0.8), on(-143, -19, 0.52, 0.8), on(46, -20, 0.27, 0.8)],
  small_cathedral: [on(80, -36, 0.46), on(10, -33, 0.6), on(-102, -34, 0.42), wall(62, 3, 0.6, 3.6)],
  small_cave: [on(14, -48, 0.36), on(90, -33, 0.85), on(-120, -36, 0.42), on(150, -48, 0.22)],
  museum_of_ethnography: [on(28, -27, 2.05), on(174, -20, 0.2, 0.8), on(54, -24, 0.15, 0.95), on(100, -24, 1.7)],
  carpentry_shop_01: [on(124, -13, 0.36, 0.7), on(90, -25, 1.4), on(-62, -11, 0.36, 0.7), on(145, -15, 0.45, 0.7)],
  bell_tower: [on(142, -36, 1.7), on(22, -45, 0.4), on(-76, -42, 0.38), on(-22, -53, 0.18)],
  vintage_measuring_lab: [on(14, -14, 0.4, 0.7), wall(31, 10, 0.4, 3), on(-164, -37, 0.2, 1.1), on(82, -40, 0.42)],
  symmetrical_garden: [on(15, -33, 0.55), on(-112, -33, 0.42, 1), on(122, -33, 0.5, 1.1), on(65, -36, 0.45)],
  debris_basement_corridor: [on(50, -43, 0.75), on(7, -27, 0.5, 1), on(120, -30, 0.95), on(-74, -30, 1.1)],
}

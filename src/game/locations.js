// Daftar lokasi di Kota Hilang
// x/z dalam satuan unit 3D, minigame = nama file di src/game/minigames/
// color = token theme.css untuk bendera marker.
export const LOCATIONS = [
  {
    id: 'rumah',
    name: 'Rumah Tua',
    minigame: 'rumah',
    position: { x: -6, z: -6 },
    color: '#A65D45',
    story: 'Pintu berderit sejak hari pertama. Ada cahaya di dalam.',
  },
  {
    id: 'sumur',
    name: 'Sumur',
    minigame: 'sumur',
    position: { x: 6, z: -4 },
    color: '#4F7A3E',
    story: 'Airnya keruh. Ada yang terbenam di dasarnya.',
  },
  {
    id: 'pasar',
    name: 'Pasar',
    minigame: 'pasar',
    position: { x: 0, z: 6 },
    color: '#E8B04B',
    story: 'Lapak-lapak kosong, tapi ada satu yang masih tertutup tirai.',
  },
  {
    id: 'gereja',
    name: 'Gereja',
    minigame: 'gereja',
    position: { x: -5, z: 4 },
    color: '#C8A97E',
    story: 'Belnya tidak pernah berbunyi. Tidak ada orang di sini.',
  },
];

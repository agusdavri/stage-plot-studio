import type { ChannelTpl } from './items';

export interface ChannelTemplate {
  id: string;
  it: string;
  en: string;
  channels: ChannelTpl[];
}

const K = (name: string, mic: string, o: Partial<ChannelTpl> = {}): ChannelTpl => ({ name, mic, ...o });

const drums8: ChannelTpl[] = [
  K('Kick', 'Beta52A', { stand: 'Corta', group: 'Drums' }),
  K('Snare', 'SM57', { stand: 'Corta', group: 'Drums', hpf: 80 }),
  K('HiHat', 'SM81', { stand: 'Corta', p48: true, group: 'Drums', hpf: 200 }),
  K('Tom 1', 'e604', { stand: 'Clip', group: 'Drums', hpf: 80 }),
  K('Tom 2', 'e604', { stand: 'Clip', group: 'Drums', hpf: 80 }),
  K('Floor', 'e604', { stand: 'Clip', group: 'Drums', hpf: 60 }),
  K('OH L', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
  K('OH R', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
];
const drums12: ChannelTpl[] = [
  K('Kick In', 'Beta91A', { p48: true, group: 'Drums' }),
  K('Kick Out', 'Beta52A', { stand: 'Corta', group: 'Drums' }),
  K('Snare T', 'SM57', { stand: 'Corta', group: 'Drums', hpf: 80 }),
  K('Snare B', 'SM57', { stand: 'Corta', group: 'Drums', hpf: 100 }),
  K('HiHat', 'SM81', { stand: 'Corta', p48: true, group: 'Drums', hpf: 200 }),
  K('Tom 1', 'e604', { stand: 'Clip', group: 'Drums', hpf: 80 }),
  K('Tom 2', 'e604', { stand: 'Clip', group: 'Drums', hpf: 80 }),
  K('Floor 1', 'e604', { stand: 'Clip', group: 'Drums', hpf: 60 }),
  K('Floor 2', 'e604', { stand: 'Clip', group: 'Drums', hpf: 60 }),
  K('Ride', 'SM81', { stand: 'Giraffa', p48: true, group: 'Drums', hpf: 200 }),
  K('OH L', 'C414', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
  K('OH R', 'C414', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
];
const drums16: ChannelTpl[] = [
  ...drums12,
  K('Kick Sub', 'Subkick', { stand: 'Corta', group: 'Drums' }),
  K('Snare 2', 'SM57', { stand: 'Corta', group: 'Drums', hpf: 100 }),
  K('Room L', 'U87', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 60 }),
  K('Room R', 'U87', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 60 }),
];
const vocals: ChannelTpl[] = [
  K('Lead Vx', 'SM58', { stand: 'Dritta', group: 'Vox', hpf: 100 }),
  K('BV 1', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
  K('BV 2', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
  K('BV 3', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
  K('Spare Vx', 'SM58', { stand: 'Dritta', group: 'Vox', hpf: 100 }),
];
const rock: ChannelTpl[] = [
  ...drums12.slice(0, 10).filter((c) => c.name !== 'Floor 2'),
  K('OH L', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
  K('OH R', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 150 }),
  K('Bass DI', 'DI attiva', { p48: true, group: 'Bass', hpf: 30 }),
  K('Bass Mic', 'Beta52A', { stand: 'Corta', group: 'Bass', hpf: 30 }),
  K('Gtr 1', 'SM57', { stand: 'Corta', group: 'Gtr', hpf: 80 }),
  K('Gtr 2', 'e906', { stand: 'Corta', group: 'Gtr', hpf: 80 }),
  K('Keys L', 'DI passiva', { group: 'Keys' }),
  K('Keys R', 'DI passiva', { group: 'Keys' }),
  K('Lead Vx', 'SM58', { stand: 'Dritta', group: 'Vox', hpf: 100 }),
  K('BV Gtr', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
  K('BV Bass', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
  K('BV Keys', 'SM58', { stand: 'Giraffa', group: 'Vox', hpf: 120 }),
];
const orchestra: ChannelTpl[] = [
  K('Vln I a', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Vln I b', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Vln II a', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Vln II b', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Viola a', 'DPA 4099', { p48: true, group: 'Strings', hpf: 120 }),
  K('Viola b', 'DPA 4099', { p48: true, group: 'Strings', hpf: 120 }),
  K('Cello a', 'DPA 4099', { p48: true, group: 'Strings', hpf: 60 }),
  K('Cello b', 'DPA 4099', { p48: true, group: 'Strings', hpf: 60 }),
  K('Cb', 'DPA 4099', { p48: true, group: 'Strings', hpf: 40 }),
  K('Flauti', 'KM184', { stand: 'Giraffa', p48: true, group: 'Woods', hpf: 150 }),
  K('Oboi', 'KM184', { stand: 'Giraffa', p48: true, group: 'Woods', hpf: 150 }),
  K('Clarinetti', 'KM184', { stand: 'Giraffa', p48: true, group: 'Woods', hpf: 120 }),
  K('Fagotti', 'KM184', { stand: 'Giraffa', p48: true, group: 'Woods', hpf: 80 }),
  K('Corni', 'C414', { stand: 'Giraffa', p48: true, group: 'Brass', hpf: 80 }),
  K('Trombe', 'M160', { stand: 'Giraffa', group: 'Brass', hpf: 120 }),
  K('Tromboni', 'MD421', { stand: 'Giraffa', group: 'Brass', hpf: 80 }),
  K('Timpani L', 'C414', { stand: 'Giraffa', p48: true, group: 'Perc' }),
  K('Timpani R', 'C414', { stand: 'Giraffa', p48: true, group: 'Perc' }),
  K('Perc', 'KM184', { stand: 'Giraffa', p48: true, group: 'Perc' }),
  K('Arpa', 'KM184', { stand: 'Giraffa', p48: true, hpf: 60 }),
  K('Main L', 'U87', { stand: 'Giraffa alta', p48: true, group: 'Main', hpf: 40 }),
  K('Main R', 'U87', { stand: 'Giraffa alta', p48: true, group: 'Main', hpf: 40 }),
  K('Direttore', 'DPA 4088', { p48: true, wl: true, hpf: 120 }),
];
const dj: ChannelTpl[] = [
  K('DJ L', 'Linea (XLR)', { group: 'DJ' }),
  K('DJ R', 'Linea (XLR)', { group: 'DJ' }),
  K('DJ Bk L', 'Linea (XLR)', { group: 'DJ' }),
  K('DJ Bk R', 'Linea (XLR)', { group: 'DJ' }),
  K('DJ Mic', 'SM58', { stand: 'Dritta', hpf: 120 }),
  K('MC WL', 'Radiomicrofono palmare', { wl: true, hpf: 120 }),
];
const choir: ChannelTpl[] = [
  K('Sopr', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 120 }),
  K('Alti', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 120 }),
  K('Tenori', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 100 }),
  K('Bassi', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 80 }),
  K('Choir L', 'C414', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 80 }),
  K('Choir R', 'C414', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 80 }),
  K('Solista', 'KSM9', { stand: 'Dritta', p48: true, hpf: 100 }),
  K('Direttore', 'Radiomicrofono palmare', { wl: true, hpf: 120 }),
];
const gospel: ChannelTpl[] = [
  ...drums8,
  K('Bass DI', 'DI attiva', { p48: true, group: 'Bass', hpf: 30 }),
  K('Organ', 'DI passiva', { group: 'Keys' }),
  K('Piano L', 'DI passiva', { group: 'Keys' }),
  K('Piano R', 'DI passiva', { group: 'Keys' }),
  K('Gtr', 'SM57', { stand: 'Corta', group: 'Gtr', hpf: 80 }),
  K('Lead Vx', 'Beta58A', { stand: 'Dritta', group: 'Vox', hpf: 100 }),
  K('Choir 1', 'SM58', { stand: 'Giraffa', group: 'Choir', hpf: 120 }),
  K('Choir 2', 'SM58', { stand: 'Giraffa', group: 'Choir', hpf: 120 }),
  K('Choir 3', 'SM58', { stand: 'Giraffa', group: 'Choir', hpf: 120 }),
  K('Choir 4', 'SM58', { stand: 'Giraffa', group: 'Choir', hpf: 120 }),
  K('Choir Amb L', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 100 }),
  K('Choir Amb R', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Choir', hpf: 100 }),
];
const jazzTrio: ChannelTpl[] = [
  K('Kick', 'D112', { stand: 'Corta', group: 'Drums' }),
  K('Snare', 'SM57', { stand: 'Corta', group: 'Drums', hpf: 80 }),
  K('OH L', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 100 }),
  K('OH R', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Drums', hpf: 100 }),
  K('Cb Mic', 'DPA 4099', { p48: true, group: 'Bass', hpf: 40 }),
  K('Cb DI', 'DI attiva', { p48: true, group: 'Bass', hpf: 40 }),
  K('Pno Lo', 'KM184', { stand: 'Giraffa', p48: true, group: 'Piano', hpf: 40 }),
  K('Pno Hi', 'KM184', { stand: 'Giraffa', p48: true, group: 'Piano', hpf: 40 }),
  K('Speech', 'SM58', { stand: 'Dritta', hpf: 120 }),
];
const songwriter: ChannelTpl[] = [
  K('Ac Gtr DI', 'DI attiva', { p48: true, hpf: 80 }),
  K('Ac Gtr Mic', 'KM184', { stand: 'Giraffa', p48: true, hpf: 100 }),
  K('Vx', 'SM58', { stand: 'Dritta', hpf: 100 }),
  K('Harp', 'SM57', { stand: 'Giraffa', hpf: 150 }),
  K('Piano L', 'DI passiva', { group: 'Keys' }),
  K('Piano R', 'DI passiva', { group: 'Keys' }),
  K('Vx Piano', 'SM58', { stand: 'Giraffa', hpf: 100 }),
  K('Spare', 'SM58', { stand: 'Dritta', hpf: 100 }),
];
const stringQuartet: ChannelTpl[] = [
  K('Vln I', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Vln II', 'DPA 4099', { p48: true, group: 'Strings', hpf: 150 }),
  K('Viola', 'DPA 4099', { p48: true, group: 'Strings', hpf: 120 }),
  K('Cello', 'DPA 4099', { p48: true, group: 'Strings', hpf: 60 }),
  K('Amb L', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Amb', hpf: 60 }),
  K('Amb R', 'KM184', { stand: 'Giraffa alta', p48: true, group: 'Amb', hpf: 60 }),
  K('Speech', 'SM58', { stand: 'Dritta', hpf: 120 }),
];
const acousticDuo: ChannelTpl[] = [
  K('Gtr 1 DI', 'DI attiva', { p48: true, hpf: 80 }),
  K('Gtr 2 DI', 'DI attiva', { p48: true, hpf: 80 }),
  K('Vx 1', 'SM58', { stand: 'Dritta', hpf: 100 }),
  K('Vx 2', 'SM58', { stand: 'Dritta', hpf: 100 }),
  K('Cajon', 'Beta91A', { p48: true }),
];
const conference: ChannelTpl[] = [
  K('Leggio', 'MX412', { p48: true, hpf: 120 }),
  K('Palmare 1', 'Radiomicrofono palmare', { wl: true, hpf: 120 }),
  K('Palmare 2', 'Radiomicrofono palmare', { wl: true, hpf: 120 }),
  K('Headset 1', 'DPA 4088', { wl: true, p48: true, hpf: 120 }),
  K('Headset 2', 'DPA 4088', { wl: true, p48: true, hpf: 120 }),
  K('PC L', 'DI USB'),
  K('PC R', 'DI USB'),
];

export const CHANNEL_TEMPLATES: ChannelTemplate[] = [
  { id: 'drums8', it: 'Batteria 8 canali', en: 'Drums 8 ch', channels: drums8 },
  { id: 'drums12', it: 'Batteria 12 canali', en: 'Drums 12 ch', channels: drums12 },
  { id: 'drums16', it: 'Batteria 16 canali', en: 'Drums 16 ch', channels: drums16 },
  { id: 'rock', it: 'Band rock (5 elementi)', en: 'Rock band (5-piece)', channels: rock },
  { id: 'vocals', it: 'Voci (1 lead + 3 cori)', en: 'Vocals (1 lead + 3 BV)', channels: vocals },
  { id: 'orchestra', it: 'Orchestra da camera', en: 'Chamber orchestra', channels: orchestra },
  { id: 'dj', it: 'DJ set', en: 'DJ set', channels: dj },
  { id: 'choir', it: 'Coro', en: 'Choir', channels: choir },
  { id: 'gospel', it: 'Gospel (band + coro)', en: 'Gospel (band + choir)', channels: gospel },
  { id: 'jazztrio', it: 'Trio jazz', en: 'Jazz trio', channels: jazzTrio },
  { id: 'songwriter', it: 'Cantautore', en: 'Singer-songwriter', channels: songwriter },
  { id: 'stringquartet', it: 'Quartetto d’archi', en: 'String quartet', channels: stringQuartet },
  { id: 'acousticduo', it: 'Duo acustico', en: 'Acoustic duo', channels: acousticDuo },
  { id: 'conference', it: 'Conferenza / parlato', en: 'Conference / speech', channels: conference },
];

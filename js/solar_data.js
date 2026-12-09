/* Solar System additions for version 3.
   Moon radii: JPL Solar System Dynamics, "Planetary Satellite Physical Parameters" (checked Dec 2026).
   Orbit sizes and periods: JPL mean orbital elements (rounded).
   Dwarf-planet orbital elements: Wikipedia infoboxes (JPL Small-Body Database values), epochs as listed. */
export const MOONS = [
  // id, planet, semi-major axis (km), period (days; negative = goes backwards), radius (km), colour
  { id: 'phobos', planet: 'mars', a: 9376, P: 0.319, R: 11.08, color: '#8c7a6b' },
  { id: 'deimos', planet: 'mars', a: 23463, P: 1.263, R: 6.2, color: '#9c8a78', name: 'Deimos' },
  { id: 'io', planet: 'jupiter', a: 421800, P: 1.769, R: 1821.49, color: '#e8d16a' },
  { id: 'europa', planet: 'jupiter', a: 671100, P: 3.551, R: 1560.8, color: '#d9cdb8' },
  { id: 'ganymede', planet: 'jupiter', a: 1070400, P: 7.155, R: 2631.2, color: '#9d917f' },
  { id: 'callisto', planet: 'jupiter', a: 1882700, P: 16.689, R: 2410.3, color: '#6f655a' },
  { id: 'mimas', planet: 'saturn', a: 185539, P: 0.942, R: 198.2, color: '#c9c4bd', name: 'Mimas' },
  { id: 'enceladus', planet: 'saturn', a: 237948, P: 1.370, R: 252.1, color: '#f4f7fb' },
  { id: 'tethys', planet: 'saturn', a: 294619, P: 1.888, R: 531.1, color: '#e3e0da', name: 'Tethys' },
  { id: 'dione', planet: 'saturn', a: 377396, P: 2.737, R: 561.4, color: '#d6d2cb', name: 'Dione' },
  { id: 'rhea', planet: 'saturn', a: 527108, P: 4.518, R: 763.5, color: '#cfcac2', name: 'Rhea' },
  { id: 'titan', planet: 'saturn', a: 1221870, P: 15.945, R: 2574.76, color: '#e0a24a' },
  { id: 'iapetus', planet: 'saturn', a: 3560820, P: 79.32, R: 734.3, color: '#8a7c6a', name: 'Iapetus' },
  { id: 'miranda', planet: 'uranus', a: 129390, P: 1.413, R: 235.8, color: '#b9b6b0', name: 'Miranda' },
  { id: 'ariel', planet: 'uranus', a: 191020, P: 2.520, R: 578.9, color: '#c8c5bf', name: 'Ariel' },
  { id: 'umbriel', planet: 'uranus', a: 266000, P: 4.144, R: 584.7, color: '#6d6a66', name: 'Umbriel' },
  { id: 'titania', planet: 'uranus', a: 435910, P: 8.706, R: 788.9, color: '#bcb3a8', name: 'Titania' },
  { id: 'oberon', planet: 'uranus', a: 583520, P: 13.46, R: 761.4, color: '#a89c90', name: 'Oberon' },
  { id: 'triton', planet: 'neptune', a: 354759, P: -5.877, R: 1352.6, color: '#d9c7c0' },
  { id: 'charon', planet: 'pluto', a: 19591, P: 6.387, R: 606.0, color: '#a7a29b' },
];

// a (AU), e, i, O = ascending node, w = argument of perihelion, M = mean anomaly at epochJD (degrees)
export const DWARFS = {
  ceres:    { a: 2.77,   e: 0.0785,  i: 10.6,    O: 80.3,    w: 73.6,    M: 291.4,   epochJD: 2459600.5, R: 469.7, color: '#a49c92', day: 9.07,
              facts: { tc: -101, found: { y: 1801, by: 'Giuseppe Piazzi' } } },
  eris:     { a: 67.69,  e: 0.44,    i: 44.18,   O: 36.02,   w: 151.66,  M: 205.11,  epochJD: 2461000.5, R: 1163, color: '#e8e4df', day: 378.9,
              facts: { tc: -231, found: { y: 2005, by: 'Michael Brown, Chad Trujillo, David Rabinowitz' } } },
  makemake: { a: 45.499, e: 0.1604,  i: 29.002,  O: 79.441,  w: 296.065, M: 170.497, epochJD: 2461000.5, R: 715, color: '#c98a64', day: 22.8,
              facts: { tc: -238, found: { y: 2005, by: 'Michael Brown, Chad Trujillo, David Rabinowitz' } } },
  haumea:   { a: 43.116, e: 0.19642, i: 28.2137, O: 122.167, w: 239.041, M: 218.205, epochJD: 2459200.5, R: 772, color: '#e9e6e0', day: 3.92,
              facts: { tc: -223, found: { y: 2004, by: 'Mike Brown team; José Luis Ortiz team' } } },
};
export const DWARF_TEXT = {
  ceres: { size: 'Radius 470 km', massLum: '0.00016 × Earth\'s mass', temp: 'About −101 °C (mean 172.5 K)', discovery: 'Discovered 1 January 1801 by Giuseppe Piazzi.',
           desc: 'The largest object in the asteroid belt and the only dwarf planet in the inner Solar System. NASA\'s Dawn spacecraft orbited it in 2015–2018 and found bright salt deposits from underground brine.' },
  eris: { size: 'Radius 1,163 km', massLum: '0.0028 × Earth\'s mass (27% more than Pluto)', temp: 'About −231 °C (mean 42 K)', discovery: 'Discovered January 2005 by M. Brown, C. Trujillo and D. Rabinowitz.',
          desc: 'The most massive known dwarf planet, on a tilted, stretched orbit that takes it out to almost 100 AU. Its discovery led to the 2006 definition of "planet".' },
  makemake: { size: 'Radius 715 km', massLum: 'About 0.0005 × Earth\'s mass', temp: '30–40 K (about −238 °C)', discovery: 'Discovered March 2005 by M. Brown, C. Trujillo and D. Rabinowitz.',
              desc: 'A bright, reddish Kuiper-Belt dwarf planet with frozen methane on its surface and one small known moon.' },
  haumea: { size: 'About 2,100 × 1,700 × 1,000 km', massLum: 'About 0.00066 × Earth\'s mass', temp: 'Below 50 K (about −223 °C or colder)', discovery: 'Found 2003–2004 by teams led by José Luis Ortiz and Mike Brown.',
            desc: 'One of the fastest-spinning large objects in the Solar System, stretched into an egg shape. In 2017 astronomers found a ring around it.' },
};

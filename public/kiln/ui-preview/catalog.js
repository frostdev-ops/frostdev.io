'use strict';
// Additional packages in this local review profile, in installed load order.
const engines = ['Kiln', 'ShroudForge', 'EML', 'XHL', 'Other'];
const packages = [
  ['Trail Rations', 'Kiln', 'Store your favourite camp meals in a travel menu.'],
  ['Weather Glass', 'EML', 'Read the approaching weather from your compass.'],
  ['Shroud Clock', 'ShroudForge', 'Display the time remaining on expeditions into the Shroud.'],
  ['Garden Rows', 'XHL', 'Align seedlings with the beds around your home.'],
  ['Cinder Salvage', 'Other', 'Mark unused equipment for salvage at the workbench.'],
  ['Dye Ledger', 'Kiln', 'Keep a journal of dyes found across Embervale.', 'dye-ledger'],
  ['Quiet Embers', 'ShroudForge', 'Soften the crackle of fires inside your home.'],
  ['Lorekeepers', 'Kiln', 'Collect discovered verses and stories in a single journal.', 'lorekeepers'],
  ['Lantern Keeper', 'EML', 'Set the light and reach of lanterns along the roads of Embervale. Choose when your waylights kindle at dusk.'],
  ['Orchard Calendar', 'XHL', 'Record harvest days and follow the seasons of your orchard.'],
  ['Craftsman Roster', 'Kiln', 'Find a craftsman and their current home at a glance.', 'craftsman-roster'],
  ['Ridge Paths', 'Other', 'Record the mountain passes you have crossed.'],
  ['Wellwater', 'Kiln', 'Show which wells are ready for another draw.'],
  ['Ashen Routes', 'EML', 'Remember a safe return path through the Shroud.'],
  ['Talent Folio', 'Kiln', 'Keep notes on the skills you want to learn next.', 'talent-folio'],
  ['Mason’s Measure', 'ShroudForge', 'Measure spans and wall heights as you build.'],
  ['Canopy Trails', 'XHL', 'Mark paths that follow the high branches of Revelwood.'],
  ['Spring Almanac', 'Other', 'Keep a record of discovered springs and wells.'],
  ['Wick & Wax', 'Kiln', 'Choose the warmth of crafted candles.'],
  ['Copper Veins', 'EML', 'Pin a discovered ore vein to your mining ledger.'],
  ['Cloth Merchant', 'ShroudForge', 'Group cloth and hides by material.'],
  ['Root Cellar', 'XHL', 'Organise harvested crops in cellar storage.'],
  ['Shoreline Notes', 'Other', 'Annotate the banks of rivers and lakes.'],
  ['Settlers’ Almanac', 'Kiln', 'Find villagers and their preferred trades.', 'settlers-almanac'],
  ['Fog Bell', 'EML', 'Ring a bell when your Shroud timer runs low.'],
  ['Stonewright', 'ShroudForge', 'Save favourite masonry pieces to a quick list.'],
  ['Wildflower Press', 'XHL', 'Catalogue wildflowers from your travels.'],
  ['Campfire Tales', 'Other', 'Keep short notes at each of your campsites.'],
  ['First Flame', 'Kiln', 'Keep a record of offerings made at each altar.', 'first-flame'],
  ['Rain Gauge', 'EML', 'Measure rainfall around your active base.'],
  ['Forge Ledger', 'ShroudForge', 'Keep track of metal orders at the forge.'],
  ['Leaf Litter', 'XHL', 'Choose the density of fallen leaves around paths.'],
  ['Waystone Index', 'Other', 'Index waystones by region and elevation.'],
  ['Scribe’s Desk', 'Kiln', 'Organise expedition notes at your writing desk.'],
  ['Chimekeeper', 'EML', 'Set a chime for dawn and dusk.'],
  ['Tanner’s Rack', 'ShroudForge', 'Track the hides curing at your workshop.'],
  ['Bee Garden', 'XHL', 'Record which flowers grow beside your hives.'],
  ['North Star', 'Other', 'Place a north bearing on the compass.'],
  ['Echo Stones', 'Kiln', 'Mark the resting places you discover in the highlands.'],
  ['Ember Watch', 'EML', 'Keep a watch on the lights of your settlement.'],
];
const makers = ['Alder & Ash', 'Kestrel', 'Greyhaven', 'Linden', 'Farwatch'];
for (const [i, [name, engine, desc, iconFile]] of packages.entries()) {
  mods.push({
    name, engine, desc, iconFile, author: makers[engines.indexOf(engine)],
    version: ['1.2.0', '1.1.3', '2.0.1', '1.0.4', '0.9.7'][i % 5],
    status: [6, 11, 20, 32].includes(i) ? 'Off' : 'On',
    side: 'Client',
  });
}
function modIconSource(mod) {
  const fallback = 'default-' + (engines.includes(mod.engine) ? mod.engine.toLowerCase() : 'other');
  return 'icons/' + (mod.iconFile || fallback) + '.png';
}
function modIcon(mod, cls = '') {
  return '<img draggable="false" class="' + cls + '" data-fallback="' + modIconSource({engine: mod.engine}) + '" src="' + modIconSource(mod) + '" alt="">';
}

function packageStatus(mod) {
  const owner = owners[ownerForMod(mod.i ?? mods.indexOf(mod))];
  return mod.status === 'On' && owner && hasRestart(owner) ? 'Needs restart' : mod.status;
}
// A missing or unreadable declared icon uses the same engine die as an omitted icon.
document.addEventListener('error', e => {
  const image = e.target;
  if (image instanceof HTMLImageElement && image.dataset.fallback &&
      image.getAttribute('src') !== image.dataset.fallback) image.src = image.dataset.fallback;
}, true);

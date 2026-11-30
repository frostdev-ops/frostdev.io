'use strict';
const families = ['Kiln', 'ShroudForge', 'EML', 'XHL', 'Other'];
const marks = ['Flame', 'Smith’s tools', 'Crystal', 'Bough', 'Compass rose'];
document.querySelector('#icon-matrix').innerHTML =
  '<thead><tr><th scope="col">Size</th>' +
  families.map((name, i) => '<th scope="col">' + name + '<small>' + marks[i] + '</small></th>').join('') +
  '</tr></thead><tbody>' + [32, 56, 128, 256].map(size =>
    '<tr><th scope="row">' + size + ' px</th>' +
    families.map((name, i) => '<td><img src="icons/default-' + name.toLowerCase() + '.png" alt="' + marks[i] + '" width="' + size + '" height="' + size + '"></td>').join('') +
    '</tr>').join('') + '</tbody>';

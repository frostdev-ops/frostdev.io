Kiln can put one effect on a weapon in the right hand only.
Copy the files into your mod beside kiln.mod.json. Keep any license.
In kiln.mod.json add "glimmerfx": "^0.1.2" under dependencies.
The gear entry should play the effect without code. To register it by hand instead, omit gear and use
Fx.AddFile("glimmer/star-edge.json");
Fx.Wear("star-gloves", "star-edge");

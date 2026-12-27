Kiln can put one effect on a weapon in the right hand only.
Copy the files into your mod, beside kiln.mod.json or your project file (.csproj). Keep any license.
In kiln.mod.json add "glimmerfx": "^0.1.2" under dependencies. If your mod has no kiln.mod.json, add this to an ItemGroup of your project file instead:
<KilnDependency Include="glimmerfx" Version="^0.1.2" />
Every project file also needs this line in an ItemGroup, so that the build takes the files along:
<None Update="glimmer/**" CopyToOutputDirectory="PreserveNewest" />
The gear entry should play the effect without code. To register it by hand instead, omit gear and use
Fx.AddFile("glimmer/flame-blade.json");
Fx.Wear("flame-daggers", "flame-blade-2");

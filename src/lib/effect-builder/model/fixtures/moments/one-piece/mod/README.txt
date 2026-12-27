For Example Coat (Armor_T0_Example_Chest).
This effect needs GlimmerFX 0.1.3.
Copy the files into your mod, beside kiln.mod.json or your project file (.csproj). Keep any license.
In kiln.mod.json add "glimmerfx": "^0.1.3" under dependencies. If your mod has no kiln.mod.json, add this to an ItemGroup of your project file instead:
<KilnDependency Include="glimmerfx" Version="^0.1.3" />
Every project file also needs this line in an ItemGroup, so that the build takes the files along:
<None Update="glimmer/**" CopyToOutputDirectory="PreserveNewest" />
The gear entry should play the effect without code.
Next, install your mod and GlimmerFX on the server and on each player's PC. Start the server and use the item. If nothing shows, the server's log says why. As an admin, type /fx worn to see the names and IDs of what you wear.

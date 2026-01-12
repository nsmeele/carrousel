# Carrouselproeven

Een React-applicatie voor het visualiseren en plannen van carrouselproeven. De app stelt gebruikers in staat om dressuurformaties te ontwerpen, animeren en te verfijnen.

## Doel

Deze tool is bedoeld voor carrouselruiters en trainers die:
- Proeven willen samenstellen uit standaard dressuur figuren
- De formaties en bewegingen visueel willen bekijken voor de training
- Timing en synchronisatie van meerdere paarden willen oefenen

## Kernconcepten

### Arena's

De app ondersteunt twee standaard KNHS arena-formaten:
- **40m x 20m** - Kleine rijbaan met letters A, K, E, H, C, M, B, F en X
- **60m x 20m** - Grote rijbaan met extra letters V, S, R, P, D en G

De arena wordt weergegeven op een HTML5 canvas met:
- Correcte letterposities volgens KNHS-standaard
- Hoefslag op 1,5 meter van de rand
- Middenlijn en optioneel 5-meter grid

### Kolonnes

Paarden worden automatisch verdeeld over twee kolonnes:
- **Linker kolonne** - Eerste helft van de paarden
- **Rechter kolonne** - Tweede helft van de paarden

Elke kolonne heeft secties (voorkant/achterkant) die relevant zijn bij kruisende figuren.

### Formaties

De app ondersteunt vijf formatietypes:

| Formatie | Beschrijving |
|----------|-------------|
| Kolonne (single_file) | Alle paarden achter elkaar, standaard 4m tussenruimte |
| Setjes (pairs) | 2 paarden naast elkaar, 2m lateraal, 4m longitudinaal |
| Drietallen (triples) | 3 paarden naast elkaar |
| Viertallen (quads) | 4 paarden naast elkaar |
| Lijn (line) | Alle paarden naast elkaar in een rechte lijn |

### Timing Modes

Drie timing-opties voor het uitvoeren van figuren:

- **Synchroon** - Alle paarden starten en bewegen tegelijk
- **Wave (kopruiter eerst)** - Elk volgend paard start met een instelbare vertraging
- **Wave (achterste eerst)** - Het achterste paard start eerst

### Spiegelmodus (Mirror)

Bij "kolonnes gespiegeld" rijden de linker en rechter kolonne tegenover elkaar - links gaat linksom, rechts gaat rechtsom. Dit is essentieel voor figuren waarbij de kolonnes elkaar ontmoeten.

### Passeer Modes

Bij figuren waar kolonnes elkaar kruisen:
- **Geen passeren** - Kolonnes rijden parallel
- **Door elkaar (linkerhand)** - Paarden passeren elkaar en wijken uit naar hun eigen kant
- **Langs elkaar** - Paarden passeren dicht naast elkaar

## Beschikbare Figuren

### Rijbaan

- **Hele baan** - Complete hoefslag rond de arena
- **Halve baan** - Bovenste of onderste helft van de arena
- **Afwenden** - Op de middenlijn, 5m, 10m of 15m lijn

### Afwenden (Hand veranderen recht)

- **A-C** of **C-A** - Over de lange middenlijn
- **B-E** of **E-B** - Over de korte middenlijn

### Van Hand Veranderen

- **Diagonaal** - K-M, M-K, H-F of F-H
- **Door een S (midden)** - S-bocht over het midden van de baan
- **Door een S (op volte)** - S-beweging binnen een volte
- **Door een S (hoekletter)** - S-bocht in de hoek
- **Rechtsomkeert** - 180 graden draai op een punt

### Slangevoltes (Serpentines)

- **3 bogen** - Drie gelijke bochten over de lengte van de arena
- **4 bogen** - Vier gelijke bochten
- **5 bogen** - Vijf gelijke bochten

### Voltes

- **Volte 5 meter** - Kleine cirkel, vaak voor gevorderde ruiters
- **Volte 10 meter** - Standaard volte
- **Volte 15 meter** - Grotere cirkel
- **Volte 20 meter** - Grote volte over halve baanbreedte

### Speciaal

- **Door elkaar rijden** - Kolonnes kruisen elkaar met passeer-offset

## Technische Implementatie

### Padgeneratie

Figuren worden mathematisch gegenereerd als een reeks punten. De `figures.ts` module bevat algoritmes voor:
- Afgeronde rechthoeken (voor baan-figuren)
- Kubieke Bezier-curves (voor S-bochten)
- Cirkelsegmenten (voor voltes en bochten)

De resolutie is 10 punten per meter voor vloeiende animatie.

### Positieberekening

De `formations.ts` module berekent voor elk paard:
1. **Formatie-offset** - Positie binnen de formatie (lateraal/longitudinaal)
2. **Timing-offset** - Vertraging bij wave-effecten
3. **Passeer-offset** - Uitwijking bij kruisende figuren

Offsets worden geroteerd naar de rijrichting voor correcte positionering.

### Animatie

De `useCarrousel` hook beheert:
- Animatie timing via `requestAnimationFrame`
- Interpolatie tussen padpunten
- State voor alle paarden (positie, rotatie, kleur)

Snelheden van 0.25x tot 2x worden ondersteund.

### Wiskunde

De `geometry.ts` module biedt vector-operaties:
- Optellen, aftrekken, schalen van punten
- Afstands- en hoekberekeningen
- Lineaire interpolatie (lerp)
- Pad-resampling voor gelijke puntafstanden
- Pad-offset voor parallel rijden

## Gebruikersinterface

### Proef Builder

Links in de interface kan de gebruiker:
1. Arena-grootte kiezen (40m of 60m)
2. Aantal paarden selecteren (2-16, even aantal)
3. Formatie en timing instellen
4. Figuren toevoegen door klikken/dubbelklikken
5. Proef-volgorde aanpassen met pijltjes

### Arena Visualisatie

Het canvas toont:
- De arena met letters en hoefslag
- Alle paarden met nummer en kleur
- Pad-preview van het geselecteerde figuur
- Real-time animatie tijdens afspelen

### Controls

Onderaan de arena:
- Play/Pause knop
- Reset knop
- Snelheidsselectie
- Tijdweergave en voortgangsbalk

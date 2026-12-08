# Postcode tables onto electorates, checked

Spending, members, complaints and survey answers often arrive by postcode, but are wanted by electorate, Statistical Area or council. Those geographies group the land differently. So we took a table where the right answer is known: the 2021 Census counts by postcode, which the ABS also publishes by federal electorate. We put the postcode table on the 2021 seats four ways and measured each seat against the ABS’s own figure. Drawn in [Plotlay](https://www.getplotlay.com). **Live version, with the video:** [getplotlay.com/showcase/postcodes-to-electorates](https://www.getplotlay.com/showcase/postcodes-to-electorates/)

![Map of Australia’s 151 federal electorates (2021 boundaries) coloured by how close the estimate of rented homes for each seat, made from a postcode table shared out by homes, comes to the ABS’s own count: most seats pale, within 1% either way, a few darker purples and browns; panels show Sydney and Melbourne closer, where seats are small and the colours are more mixed.](visuals/apportion_16x9.jpg)

A table by postcode put on the 151 federal electorates with Plotlay’s Align to electorates, then checked seat by seat against the ABS’s own Census counts. Shared out by homes, half the seats come within 1.3% of the ABS count for rented homes; given whole, 63 seats are off by 5% or more.

## Postcodes, Statistical Areas and electorates

Australian data is usually keyed to one of a handful of geographies, and each groups the land differently:

- **Postcodes.** The ABS’s postal areas, its approximation of Australia Post postcodes.
- **Statistical Areas.** The ABS’s own areas: mesh blocks (most hold 30 to 60 homes), built up into SA1, SA2, SA3 and SA4.
- **Electorates.** Federal and state seats, redrawn from time to time.
- **Councils.** Local government areas.

A dataset arrives keyed to one of these, and the answer is often wanted in another. One area can sit wholly inside another, or straddle two or three, so you can’t simply add one up into the other.

**The building block.** The ABS builds its postal areas, Statistical Areas, council areas and electorates from the same mesh blocks. So Plotlay can see exactly how each postcode divides between seats, and where its homes are on each side.

**Alignment.** A postcode wholly inside one seat gives its data to that seat as a fact: 2,059 of the 2,641 postcodes here. The share of a seat’s total resolved that way is its alignment rate (“share by fact”: 60% of rented homes here), and it sets the seat’s confidence, High, Medium or Low. The other 582 postcodes straddle seats; their data is allocated by the homes on each side (or given whole to the seat with most of them).

**What the check measures.** The ABS publishes the same 2021 Census counts by postcode and by federal electorate, so the right answer is known. For each of the 151 seats and nine Census counts (1,359 figures), Plotlay’s re-allocated figure is compared with the ABS’s own count for that seat. The median difference, 1.35% shared out by homes, is the typical gap: the accuracy of the allocation, not the alignment rate. The two are linked: seats with more of their total aligned land closer (the median High seat within 0.68%, Low within 2.14%).

**Beyond electorates.** The same mesh block evidence lets Plotlay align postcodes to councils, SA1s to postcodes, and SA2s and councils to seats. Electorates are the worked example because the ABS publishes the answer.

[![Open in Plotlay](https://img.shields.io/badge/Open_in-Plotlay-1d4f91)](https://app.plotlay.io/?example=postcodes-to-electorates&as=client)

| Figure | What |
|---|---|
| 1.35% | Within 1.35% of the ABS count: the median seat, shared out by homes, over nine Census counts; 4.52% given whole by people |
| 85% | of seat figures within 5% of the ABS count when shared out; 52% when each postcode is given whole |
| 60% | of rented homes resolved by fact: their postcode lies wholly within one seat |
| 2,059 of 2,641 | postcodes wholly within one 2021 seat; the other 582 shared out by their homes |
| 0.68% to 2.14% | Seats Plotlay rates High land within 0.68% of the ABS count; Low, within 2.14% (the median seat, shared out by homes) |

## What's here

| File | What |
|---|---|
| [`data/seat_check.csv`](data/seat_check.csv) | Every seat (151, 2021 boundaries) for each of the four ways: its share resolved by fact, confidence, and for ten Census counts Plotlay’s estimate, the ABS figure and the difference as a percentage of the ABS figure (columns `*_err_pct`) |
| [`data/runs.json`](data/runs.json) | Per way: the median, 90th percentile and largest difference from the ABS count per count, seats within 1% and 5%, level counts, the reconciliation and the method in words |
| [`data/confidence.json`](data/confidence.json) | How close the median seat comes to the ABS count, by seat confidence, two ways |
| [`data/align_answer.json`](data/align_answer.json) | The connector’s align_areas answer for rented homes (shared by homes) |
| [`scripts/02_align.mjs`](scripts/02_align.mjs) | Align ABS 2021 Census counts by postal area (POA) onto the 2021 federal electorates with Plotlay's own alignment engine (src/core/align.js: alignTable, the code behind the app's "Align to electorates" and the connector's align_areas), then check each seat against the ABS's own counts for the same electorates. |
| [`scripts/03_project.mjs`](scripts/03_project.mjs) | The example project (templates/postcodes-to-electorates): a postcode table (2021 Census rented homes by postal area, ABS) aligned onto the 2021 federal electorates by Plotlay's connector (align_areas: postcodes only, ladder L3 then L4, residential mesh blocks, apportioned), the electorates from Use boundaries with the ABS's own count for each seat and how close four ways of aligning come (scripts/02_align.mjs, the same engine), and the charts. |
| [`common/`](common) | The harness that runs Plotlay’s connector tools in Node against a Plotlay checkout, the chart renderer, and the population-weighted overlaps |
| [`visuals/`](visuals) | The charts and maps (JPEG, wide ones also SVG) and the video |

The CSVs load as they are into Power BI or pandas. The scripts run against a checkout of Plotlay (they use its engine and connector code) and the public boundary and data files it reads.

## Method

- **A table with a known answer.** The ABS 2021 Census General Community Profile by postal area: people, occupied homes, rented homes, social housing, flats, the journey to work, working at home, degrees and unemployment, for 2,641 postcodes. The ABS publishes the same profile by Commonwealth Electoral Division (2021 boundaries), which is the answer to check against.
- **Align to electorates.** Plotlay looks at each postcode through the 2021 ABS mesh blocks it covers. A postcode wholly within one seat is counted there as a fact (level L3). A postcode across a seat line (L4) is an estimate: either given whole to the seat with most of it, or shared out by its blocks.
- **Four ways.** Given whole or shared out, and weighted by Census people or by residential mesh blocks (homes). Each seat’s figure is set against the ABS count for that seat; the difference is a percentage of the ABS count.

## Read it carefully

- The check is on 2021 boundaries with 2021 Census counts by postal area (ASGS Edition 3). Postal areas are the ABS’s approximation of Australia Post postcodes, built from mesh blocks; a postcode used for PO boxes only has no area.
- The persons count is left out of the pooled figures: shared out by people, it would match by construction.
- The difference is measured against the ABS count by electorate, which the ABS adjusts slightly for privacy; small seat counts (social housing in some seats) move most.
- Your own table may not be spread like the Census: spending sits where businesses are, not where people live. The confidence and share by fact say how much of the answer is estimate.

## Credits

Census: Australian Bureau of Statistics, 2021 Census of Population and Housing, General Community Profile by Postal Area and by Commonwealth Electoral Division (2021), CC BY 4.0. Boundaries and mesh blocks: ABS, ASGS Edition 3 Postal Areas, Mesh Blocks and Commonwealth Electoral Divisions (2021), CC BY 4.0; simplified and converted by Plotlay. Map: Plotlay’s Quiet base map, © OpenStreetMap contributors (ODbL), tiles Protomaps.

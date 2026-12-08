# Postcode tables onto electorates, checked

Spending, members, complaints and survey answers often arrive by postcode, but decisions are made by electorate. Postcodes and seats do not line up. So we took a table where the right answer is known: the 2021 Census counts by postcode, which the ABS also publishes by federal electorate. We put the postcode table on the 2021 seats four ways and measured each seat against the ABS’s own figure. Drawn in [Plotlay](https://www.getplotlay.com). **Live version, with the video:** [getplotlay.com/showcase/postcodes-to-electorates](https://www.getplotlay.com/showcase/postcodes-to-electorates/)

![Map of Australia’s 151 federal electorates (2021 boundaries) coloured by how close the estimate of rented homes for each seat, made from a postcode table shared out by homes, comes to the ABS’s own count: most seats pale, within 1% either way, a few darker purples and browns; panels show Sydney and Melbourne closer, where seats are small and the colours are more mixed.](visuals/apportion_16x9.jpg)

A table by postcode put on the 151 federal electorates with Plotlay’s Align to electorates, then checked seat by seat against the ABS’s own Census counts. Shared out by homes, half the seats come within 1.3% of the ABS count for rented homes; given whole, 63 seats are off by 5% or more.

## What the postcode table is, and what Plotlay does with it

Organisations hold their numbers by postcode: customers, members, spending, complaints. MPs, funding and decisions work by electorate. A postcode can sit in two or three seats, so you can’t simply add up postcodes for each seat.

The postcode table here is the 2021 Census counts for each of Australia’s 2,641 postcodes: people, homes, rented homes and more. We used it because the ABS also publishes the same counts by federal electorate, so the right answer for every seat is known.

- A postcode wholly inside one seat goes to that seat as it is: 2,059 of them.
- A postcode across a seat line is either given whole to the seat with most of it, or shared out between its seats by where its homes are: the other 582.
- The seat figures that come out are set beside the ABS’s own count for each seat, to see how close they come.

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
- **Four ways.** Given whole or shared out, and weighted by Census people or by residential mesh blocks (homes). The measure is Plotlay’s estimate for each seat, made from the postcode table, against the count the ABS publishes for that seat; the difference as a percentage of the ABS count.

## Read it carefully

- The check is on 2021 boundaries with 2021 Census counts by postal area (ASGS Edition 3). Postal areas are the ABS’s approximation of Australia Post postcodes, built from mesh blocks; a postcode used for PO boxes only has no area.
- The persons count is left out of the pooled figures: shared out by people, it would match by construction.
- The difference is measured against the ABS count by electorate, which the ABS adjusts slightly for privacy; small seat counts (social housing in some seats) move most.
- Your own table may not be spread like the Census: spending sits where businesses are, not where people live. The confidence and share by fact say how much of the answer is estimate.

## Credits

Census: Australian Bureau of Statistics, 2021 Census of Population and Housing, General Community Profile by Postal Area and by Commonwealth Electoral Division (2021), CC BY 4.0. Boundaries and mesh blocks: ABS, ASGS Edition 3 Postal Areas, Mesh Blocks and Commonwealth Electoral Divisions (2021), CC BY 4.0; simplified and converted by Plotlay. Map: Plotlay’s Quiet base map, © OpenStreetMap contributors (ODbL), tiles Protomaps.

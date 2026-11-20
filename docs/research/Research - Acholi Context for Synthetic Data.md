---
type:
  - research
status:
  - reference
date: 2026-11-15
---
# Acholi context for synthetic data

Research for the experimental 500-person local demonstration. This is a bounded evidence base and generator guidance, not a validated population model or an authentic 500-name corpus. No real person's complete identity should be copied. Implementation is separate from this note. See [Project Direction](<../design/Project Direction.md>) and [AcholiWeb - MOC](<../AcholiWeb - MOC.md>).

**Accepted user requirement:** the main users are Acholi, with worldwide diaspora connections and spouses who may use other naming traditions. Include international spouses and mixed naming traditions. Names must not determine ethnicity, nationality or family relationships. This requirement comes from the design interview, not an estimate derived from the research below.

## Places and identity

The Uganda Investment Authority identifies **Agago, Amuru, Gulu, Kitgum, Lamwo, Nwoya, Omoro and Pader** as Acholi districts, and also names **Gulu City** and **Kitgum Municipality**. These are useful regional anchors. Its introductory administrative-unit count is internally inconsistent with its enumeration; use the named places rather than reproducing that count. [UIA, Acholi investment-profile launch](https://ugandainvest.go.ug/uia-launches-investment-profile-for-acholi-sub-region-in-northern-uganda/).

The Ministry of Local Government distinguishes **Lira/Oyam/Apac as Lango**, **Arua/Adjumani as West Nile**, and **Moroto/Abim as Karamoja**. “Northern Uganda” should therefore not become an interchangeable label for Acholi. The explorer warns that its boundary shapes use a simplified 2020 layer and later changes need validation. [Ministry explorer](https://molg.go.ug/explorer/).

**Recommendation:** represent a place with its type and parent geography. Keep Gulu City distinct from Gulu District and a town from its namesake district. Separate ancestral/home area, birthplace and present residence; residence alone must not determine ethnicity. Do not invent coordinates or treat district centres as everybody's exact location.

## Names: evidence and limits

Charles Amone's 2014 study reports ethnographic methods and 70 respondents, including elders, cultural leaders and parents. It connects names to birth circumstances and family experience. Its tables provide these **individual name components**, listed under male/female headings; these are not full identities or instructions to assign relatives the same surname. [Amone, pp. 18–22](https://ijournals.in/wp-content/uploads/2017/07/IJSRC-2505.pdf).

| Male-labelled component | Female-labelled component |
| --- | --- |
| Oceng | Aceng |
| Owor | Awor |
| Otyeno | Atyeno |
| Onyango | Anyango |
| Mwaka | Lamwaka |
| Otim | Atim |
| Oyoo | Ayoo |
| Olum | Alum |
| Odero | Adero |
| Owino | Lawino |
| Okot | Akot / Lakot |
| Ojok | Ajok |
| Ouma | Auma |
| Opiyo | Apiyo |
| Ocen | Acen |
| Okello | Akello |
| Odong | Adong |
| Omara | Lamaro |
| Ogena | Ageno |
| Okwera | Akwero |

The table transcribes spellings from [Amone, pp. 20–22](https://ijournals.in/wp-content/uploads/2017/07/IJSRC-2505.pdf). His account associates Opiyo/Apiyo with the elder twin, Ocen/Acen with the younger twin, and Okello/Akello with a following child. These observations are contextual, not universal present-day rules; the study does not establish name frequencies.

The **Peace Corps Acholi Language Manual (2009)** describes an Acholi name alongside a Christian/religious name; Henry is its religious-name example. It describes optional appended paternal **or maternal** names and some families adopting inherited family names. Its grammar says male O- and female A- beginnings are common, while examples such as Lawino show exceptions. This training manual is dated, its two-name wording is broad, and it is hosted by an archive rather than a Peace Corps government page. Treat it as a historical practitioner source, not a universal current naming specification. [Manual, PDF pages 23 and 151](https://www.livelingua.com/peace-corps/acholi/Acholi%20Language%20Manual%20June%202009.pdf).

**Recommendations:** store a display name flexibly; keep name components optional and editable. Use the documented components to build invented combinations with ordinary given names, retaining a synthetic marker and stable person ID. Allow repeated display names. Do not make kinship depend on shared names; do not infer gender, religion, birth history or ethnicity from a name. Do not mechanically swap every O- for A-, manufacture meanings, force a father's last name onto every child, or derive spouses' names automatically. The pool is deliberately small and repetitive; variety must also come from relationships and profile attributes. Any expanded name list, spelling variants, contemporary ordering and surname inheritance need local Acholi review.

## Work, family and diaspora variety

The Ministry of Finance's **Gulu City DINE profile, 2023/24** lists licensed businesses in trade, manufacturing, accommodation/food, mechanical repairs, business support, construction/real estate, finance, health/social services, education, information/communication, logistics and agriculture/forestry/fishing. These supply defensible category labels. Their city licensing counts are not occupation shares or regional demographic weights. [MoFPED Gulu profile](https://development.finance.go.ug/gulu-city-investment-and-enterprise-dine-profile-202324).

The **Lwo Cultural Group**, a volunteer-run Acholi community charity based in Canning Town, describes UK community activity including language classes, dance/drumming, tailoring and support for older people. This directly supports including a UK diaspora connection and varied community skills; it establishes no diaspora proportion. [Lwo Cultural Group](https://lwoculturalgroup.net/).

**Generator recommendations, not demographic findings:**

- Cover the eight district anchors plus urban residents; add a deliberately selected Kampala residence and a small UK-resident group. Kampala is an illustrative scenario here, not a measured migration finding.
- Create multigeneration families, siblings, partners, relatives in different residences and people without linked relatives. Use explicit relationships and plausible ages rather than surname matching. Shared person records can exist without accounts.
- Include international spouses with independently chosen names and birth/residence countries. Preserve their naming traditions rather than converting every partner into an Acholi name pattern; research additional traditions separately if detailed cultural rules are needed.
- Vary broad work categories above; possible invented services include produce trading, farm supplies, tailoring, repairs, building work, catering, teaching, nursing, bookkeeping and digital support. These are scenario choices, not claims about specific real businesses or the typical Acholi occupation.
- Include learners, older people, people with several skills, employed and self-employed people, businesses with multiple workers, and some people with no professional profile. Vary availability and profile completeness independently.
- Label charts **synthetic demonstration data**. Choose counts to exercise searches, maps, family graphs and empty states; publish no implied population, migration, gender, faith, family-size or occupation distributions.

## Remaining uncertainty

No contemporary representative naming corpus, prevalence estimates or validated clan dataset was established. Do not invent clan memberships, religious affiliation, displacement histories or personal trauma from these sources. The official Acholi 2024 census PDF surfaced on Kitgum District's site but exceeded the browsing tool's size limit; no census figures were extracted or used. Local review remains necessary before presenting this seed data as culturally representative.

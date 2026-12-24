// Town coordinates for the homepage map. The view covers 37.45 to 37.95 N and 122.30 to 121.36 W.
export const W = 1000, H = 672;
export const project = (lat, lon) => [((lon + 122.30) / .94) * W, ((37.95 - lat) / .5) * H];
// side: where the label sits. note: one checkable fact that affects cost or commute.
export const TOWNS = {
  "san-ramon": { at: [37.7799, -121.9780], side: "right", note: "Dougherty Valley homes can carry special taxes that vary by parcel. Check the tax bill before you compare prices." },
  danville: { at: [37.8216, -121.9999], side: "left", note: "On I-680 with no BART station in town. Dues vary widely, so ask for the HOA budget in gated communities." },
  dublin: { at: [37.7022, -121.9358], side: "left", note: "End of the BART line to San Francisco. Several newer neighborhoods carry Mello-Roos taxes. Older west-side tracts usually don’t." },
  pleasanton: { at: [37.6624, -121.8747], side: "below", note: "Two BART stations shared with Dublin, plus an ACE train station downtown." },
  livermore: { at: [37.6819, -121.7680], side: "right", note: "Two ACE train stations. BART riders drive or take a bus to Dublin/Pleasanton." },
  fremont: { at: [37.5485, -121.9886], side: "right", note: "BART, ACE and I-880 all run through the city. Prices vary a lot between districts." },
  tracy: { at: [37.7397, -121.4252], side: "left", note: "Typical values run well below the Tri-Valley’s. Drive the Altamont Pass at your real commute hour before you decide." },
  "mountain-house": { at: [37.7749, -121.5450], side: "above", note: "A newer community where special taxes are common. Read the parcel’s tax bill line by line." },
};

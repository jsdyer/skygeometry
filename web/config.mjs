/** Editable starting points. Visitors may use any supported coordinates/location. */
export const config = Object.freeze({
  locations: [
    {
      name: "Langley, BC",
      latitude: 49.105,
      longitude: -122.658,
      timeZone: "America/Vancouver",
    },
    {
      name: "Halifax, NS",
      latitude: 44.649,
      longitude: -63.575,
      timeZone: "America/Halifax",
    },
    {
      name: "Vancouver, BC",
      latitude: 49.283,
      longitude: -123.121,
      timeZone: "America/Vancouver",
    },
    {
      name: "Charlottetown, PE",
      latitude: 46.2382,
      longitude: -63.1311,
      timeZone: "America/Halifax",
    },
    { name:"Whitehorse, YT", latitude:60.721, longitude:-135.057, timeZone:"America/Whitehorse" },
    { name:"Toronto, ON", latitude:43.653, longitude:-79.383, timeZone:"America/Toronto" },
    { name:"Montréal, QC", latitude:45.502, longitude:-73.568, timeZone:"America/Toronto" },
    { name:"Victoria, BC", latitude:48.428, longitude:-123.366, timeZone:"America/Vancouver" },
    { name:"St. John’s, NL", latitude:47.562, longitude:-52.713, timeZone:"America/St_Johns" },
  ],
  targets: [
    {
      name: "Andromeda Galaxy · M31",
      ra: "00:42:44.3",
      dec: "+41:16:09",
      epoch: "J2000",
    },
    {
      name: "Orion Nebula · M42",
      ra: "05:35:17.3",
      dec: "-05:23:28",
      epoch: "J2000",
    },
    { name: "Sirius", ra: "06:45:08.9", dec: "-16:42:58", epoch: "J2000" },
    { name: "Polaris", ra: "02:31:49.1", dec: "+89:15:51", epoch: "J2000" },
  ],
  demos: [
    { id:"orion", label:"Follow Orion", place:"Langley, BC", target:"Orion Nebula · M42", local:"2026-12-20T19:00",
      hint:"Orion starts just below the eastern horizon. Find its highest point in darkness, then follow it below the western horizon." },
    { id:"andromeda", label:"Does M31 ever set?", place:"Langley, BC", target:"Andromeda Galaxy · M31", local:"2026-10-15T19:00",
      hint:"Check the low point. From Langley, the centre of Andromeda just clears a level horizon. Change the place to Halifax and see what happens." },
    { id:"polaris", label:"Find north in Halifax", place:"Halifax, NS", target:"Polaris", local:"2026-12-20T19:00",
      hint:"Follow Polaris through a day. Its height stays close to the observer’s latitude and its bearing stays close to true north." },
    { id:"summer", label:"Whitehorse in June", place:"Whitehorse, YT", target:"Andromeda Galaxy · M31", local:"2026-06-21T19:00",
      hint:"Andromeda stays above the horizon. Look at the sky shading to see why that alone does not make this a good night for faint galaxies." },
  ],
  plotStepMinutes: 10,
  maxCsvRows: 2000,
  maxCsvBytes: 1024 * 1024,
});

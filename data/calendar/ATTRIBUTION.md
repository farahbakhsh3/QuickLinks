# Calendar data attribution

The bundled Solar Hijri 1405 records are adapted from **FarsiUI**:

- Repository: https://github.com/MiladJoodi/FarsiUI
- Holiday records: https://github.com/MiladJoodi/FarsiUI/blob/main/calendar/years/1405/holidays.json
- Event records: https://github.com/MiladJoodi/FarsiUI/blob/main/calendar/years/1405/events.json
- Upstream identifies the University of Tehran Calendar Center (calendar.ut.ac.ir) as the source of the official calendar records.
- Bundled upstream data versions: holidays 1405.2.2; events 1405.2.3.

The upstream repository's LICENSE.md contains the MIT License and the notice "Copyright (c) 2023 shadcn". A copy of that license notice is included in LICENSE-MIT.txt.

The data is provided as-is. Daily official lunar dates are obtained from Persian-Calendar.com using its monthly calendar endpoint. QuickLinks displays only records with `hijri.estimate === false`; dates marked as estimates are never labeled official. Source: https://www.persian-calendar.com/developers. The API is used without credentials, and its monthly response is cached locally for 24 hours. The service is used without warranty and may apply rate limits or become unavailable.

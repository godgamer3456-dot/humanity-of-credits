HUMANITY – HELP & RESCUE NETWORK (FRONT-END DEMO)

FILES
- index.html : app pages and layout
- style.css  : classical government-inspired responsive design
- app.js     : demo login, reports, location, acceptance, completion, verification and points
- data.json  : configurable demo credit values

RUN
1. Extract the ZIP.
2. Open the folder in Visual Studio Code.
3. Install the "Live Server" extension (or use another local static web server).
4. Right-click index.html and choose "Open with Live Server".
   A local server is recommended because the app loads data.json with fetch().
5. Sign in using:
   Citizen / Volunteer: HELP123
   Government Staff: STAFF123

DEMO FLOW
1. Sign in as a citizen and create a report.
2. Log out and sign in as a different citizen to accept it.
3. The accepting citizen can mark assistance complete.
4. Log out and sign in as government staff to verify the completion.
5. The reporter and verified rescuer then receive demo points in their credit screens.

IMPORTANT LIMITATIONS – NOT FOR REAL EMERGENCY USE
This is a browser-only demonstration. It does NOT send notifications, contact hospitals,
Blue Cross, government departments, police, ambulance services or volunteers. It does
NOT transfer money or connect to bank accounts. Data is stored in the current browser's
localStorage and is not shared between different users or devices. Demo access codes are
visible in app.js and are not secure authentication.

A real government deployment needs, at minimum:
- A secure backend, database, encrypted storage and role-based authentication.
- Verified responder and organisation onboarding, geographic routing and consent controls.
- Server-side notification delivery (SMS/push/email) and an audited dispatch workflow.
- Staff review, duplicate/fraud detection, evidence retention rules and appeal process.
- A privacy impact assessment, legal review, data protection safeguards and accessibility testing.
- A government-approved funding and payment process before promising any cash reward.
- Emergency-service escalation and clinical/veterinary guidance designed by qualified professionals.

SAFETY
Do not approach dangerous scenes, enter unsafe areas, or attempt medical procedures beyond
your training. Contact qualified emergency services. In India, call 112 for immediate
emergencies. The prototype must never be represented as an official government service.

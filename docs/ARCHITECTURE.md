# CTF Ticket Bot architecture

## System Overview

The Worker accepts signed Discord interactions, reads challenge metadata through its configured website service binding and sends ticket updates to Discord. The request handler and category picker live in `src/index.js` and `src/category-picker.js`.

## Trust & Data Boundaries

The Worker validates the Discord signature and checks the reviewer role. The website catalog credential stays in Worker secret storage. The Worker treats submitted links as text.

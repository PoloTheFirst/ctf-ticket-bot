<p align="center"><img src="ui/ctf-ticket-bot.png" width="44" height="44" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">CTF Ticket Bot architecture</h1>

<p align="center"><a href="../README.md">Ehekatl CTF Ticket Bot</a> · <a href="README.md">Guides</a> · <a href="STATUS.md">Release guide</a> · <a href="VERSIONS.md">Versions</a></p>

## System Overview

The Worker accepts signed Discord interactions, reads challenge metadata through its configured website service binding and sends ticket updates to Discord. The request handler and category picker live in `src/index.js` and `src/category-picker.js`.

## Trust & Data Boundaries

The Worker validates the Discord signature and checks the reviewer role. The website catalog credential stays in Worker secret storage. The Worker treats submitted links as text.

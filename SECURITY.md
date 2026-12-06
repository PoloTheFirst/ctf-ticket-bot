# Security policy

## Supported Versions

Use the current release recorded in `version.txt` when reporting an issue. Include the affected commit if you use a development checkout.

## Reporting a Vulnerability

Contact the repository owner privately with the affected version, impact and reproduction conditions. Keep real tokens, server IDs, private messages and challenge submissions out of public issues.

## Credential boundary

The Worker validates the Discord signature and checks the reviewer role. The website catalog credential stays in Worker secret storage. The Worker treats submitted links as text.

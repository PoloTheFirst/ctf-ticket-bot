# CTF Ticket Bot status

The stable version is **v1.1.3**. The bot runs on Cloudflare Workers. Discord guild commands launch private challenge reviews and public platform support tickets.

The bot reads the website Worker through its Cloudflare HTTP service binding. Both website readers retry transient gateway errors once. The v1.1.3 live test saved the picked category on the first draft and in one private ticket, passed the pre-check and archived the test thread.

During v1.0.2 verification the live new-challenge form listed all seven website categories. A synthetic draft accepted an empty tags field and later accepted comma-separated tags through Edit details. The resulting private thread displayed the selected category and deduplicated tags, and all four pre-checks passed.

- [Current release entry](../CHANGELOG.md)
- [Version registry](_meta/versions.json)
- [Current release verification report](history/v1.1.3/release/reports/2026-11-28__v1.1.3__release__category-carryover__report__r01.md)
- [v1.1.2 verification report](history/v1.1.2/release/reports/2026-11-28__v1.1.2__release__website-retry__report__r01.md)
- [v1.1.1 verification report](history/v1.1.1/release/reports/2026-11-28__v1.1.1__release__worker-service-binding__report__r01.md)
- [v1.1.0 verification report](history/v1.1.0/release/reports/2026-11-28__v1.1.0__release__website-cutover__report__r01.md)
- [v1.0.2 verification report](history/v1.0.2/release/reports/2026-11-28__v1.0.2__release__challenge-categories__report__r01.md)
- [v1.0.1 verification report](history/v1.0.1/release/reports/2026-11-28__v1.0.1__release__new-challenge-form__report__r01.md)
- [v1.0.0 verification report](history/v1.0.0/release/reports/2026-11-28__v1.0.0__release__ticket-bot__report__r01.md)
- [Deployment guide](../deployment_guide.md)

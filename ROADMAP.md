# RiftVault development roadmap

## Current: 0.2.0 candidate (Phase 1)

- [x] Legacy localStorage collection key retained (riftvault-v1)
- [x] Continuous camera capture, one confirmed card at a time
- [x] Manual correction before saving; never auto-add an OCR guess
- [x] Image-file scanning fallback and Stop Camera
- [ ] Android camera acceptance test with Twilight Shroud — Vendetta 031
- [ ] Reliable recognition of arbitrary cards via offline card catalog
- [ ] Automated browser end-to-end tests

## Later phases
2. Pricing: only licensed/authorized data; never scrape TCGplayer without permission.
3. Deck importing and legal deck validation.
4. Collection-aware deck recommendations and shopping links.
5. Offline recognition model trained on legally usable images.

## Known issues / risk tracker
- OCR library is downloaded from a public CDN on first use; camera OCR is not fully offline until assets are locally hosted.
- Generic OCR is not reliable for arbitrary cards or codes; all results require confirmation.
- Browser localStorage can be cleared by device/browser settings; export backups frequently.
- Camera access requires HTTPS/localhost and browser permissions.
- Current code has no fully validated automated end-to-end device testing.

## Data safety
Do not change or overwrite the existing `riftvault-v1` key during upgrades. Any future storage migration must be versioned, reversible and tested using backups. Never place user collection data in service-worker caches.

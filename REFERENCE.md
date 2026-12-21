# Discovery · Advanced guide

[Back to quick start](README.md) · [Français](fr/REFERENCE.md)

## Ranking modes

- **Mixed** is the default, including after upgrading a profile with no saved mode. It combines all eligible tags and performers using your profile weights.
- **Weighted tags** uses all eligible tags for history. Preferred tags still add points.
- **Classic** scores all enabled categories including studios, as in 0.4.3. Similarity always uses the separate metadata comparison below.

## Similar scenes on scene pages

In **Discovery → Settings → Active profile**, enable **Show similar scenes on scene pages**. This option starts off and is saved per profile in this browser. Below the player and details, native cards load in groups of twelve. Choose **Show more** for the next group. The grid uses the same ranking as **Similar scenes**, including profile exclusions and the playback filter. The current scene never appears. Sync starts as the grid approaches the viewport.

## Stash favorites and ratings

Under **Settings → Profile weights**, adjust Stash favorites (10/10), performer ratings (8/10) and studio ratings (7/10). Zero disables a signal. Existing profile settings are preserved. **My tastes** shows individual contributions before category weights. **Why this scene?** lists matching feedback.

Each sync reads hearts on tags, performers and studios and ratings on performers and studios without writing those fields to the persistent cache. Use **Refresh** after editing Stash. A scene gets at most one heart bonus per category. A matching local preference replaces that heart bonus when it already contributes. Exclusions take priority. Eligible rated performers share one averaged score after conversion using the scene rating curve. Mixed mode includes explicit studio hearts and ratings. Tags mode stays limited to tags. Similarity weights shared and distinct features. Theme API results use the same rules.

## Ratings and O activity

In **Settings → Profile weights**, adjust scene ratings (8/10 by default) and O weight (0/10 by default) separately. Zero disables a signal. Both use shared Stash data independently of play learning. **My tastes** shows how many rated scenes have metadata.

Ratings above 50/100 favor the scene and matching features. Lower ratings reduce scores. Missing ratings and 50 are neutral. Three, four and five stars contribute 70%, 85% and 100% of the positive rating signal. Intermediate ratings are interpolated linearly between anchors. O totals are scaled by log(1 + total) relative to the category maximum after credit sharing. Wrapped keeps raw counts. Each O adds weight to tags and studio, with credit split among eligible performers. Exclusions take priority. Signal strength is bounded per category. Similar scenes use weighted intersection over weighted union. A low candidate rating can further reduce similarity. No overlap means no match. Direct ratings work even without metadata.

**Recap → O activity** shows records, three rankings, hourly and weekday habits, a calendar and monthly favorites. Choose a year for an annual O recap. With all dates selected the calendar and monthly leaders use the latest year with dated events. Uncheck the O option to leave these slides out of the full history recap. Journal periods exclude them. Pages advance after ten seconds except for the final card. The music button enables an optional local soundtrack.

Discovery reads scene counters and O dates directly from Stash. Insights is optional. O events never create plays. Undated counts appear only in overall totals and rankings. Dates use local time and weeks start on Monday. A streak can end today or yesterday. Ratings and O data stay in memory and are excluded from Discovery’s IndexedDB cache.

## Indirect preferences

Adjust four caps per profile in **Settings → Indirect preferences**. Performers influence tags at 25% and studios at 15%. Studios influence performers at 20% and tags at 20%. Set all four to zero to restore the previous scoring. **My tastes** displays the extra points. Home shelves, recommendations, weighted similarity and compatible themes use this signal.

Only the strongest explicit positive preference per performer or studio starts a link (local preference, weighted Stash heart or weighted individual rating). Bonuses never propagate again. Multiply that signal by the rate and the fraction of eligible source scenes associated with the target. Three extra scenes in the denominator reduce the influence of small samples. Eligible performers split credit for a studio scene. Tag bonuses are multiplied by the fraction of eligible library scenes without the tag. Aggregate contributions are capped per link and target. A recommendation receives only the strongest bonus per category. Exclusions remain in force.

## Adaptive links and tag combinations

Under **Settings → Indirect preferences**, performer and studio links blend linear frequency with its square root as the source sample grows. A single scene keeps the original frequency. Caps and small sample adjustments still apply. Links to tags retain their previous calculation.

Enabled viewing, scene rating and O signals teach pairs and triples. A pair needs two distinct positive scenes and a triple needs three. Low ratings reduce evidence. Common tags carry less weight. On heavily tagged scenes, combination training considers up to twenty of the rarest recurring tags. Individual tag ranking still considers all eligible tags.

Only the strongest full match adds a bonus to a scene, capped by default at 0.3 points before category weighting. Similarity requires a combination shared by both scenes. **My tastes** displays the top ten combinations and **Why this scene?** shows the match. To restore v0.9.6 scoring, disable adaptive links and set combination weight to zero.

## Local cache

After checking Stash access, Discovery updates the IndexedDB snapshot before showing results. **Refresh** repeats this check. Each sync reads a compact list of all scene IDs, timestamps and play counts, plus tag, performer and studio names. Only new or changed scene details are fetched in batches of 500. Missing IDs are removed. Counter changes do not require a new timestamp. A changed snapshot is written as a single transaction. If storage fails the results remain usable for this session.

**Rebuild cache** forces a fresh download. Use it after restoring a database or changing associations or filenames without changing scene timestamps. If the library changes mid-sync, refresh again. If sync fails, retry before browsing.

**Clear cache** removes the snapshot, leaving preferences intact. The browser stores scene titles or fallback filenames, IDs, timestamps, relationships, names and play counts locally. No video or thumbnail files are stored by the plugin. Discovery profiles in the same browser profile share this data for this site and base path. Clear it before switching users or uninstalling. Remove the stash-discovery.v1 local storage entry separately to reset profiles. Library sync is read-only. Recap uses Stash plugin operations for session summaries and optional recording.

## Recap

Historical rankings use cumulative Stash history before profile preferences. Each percentage is a share of the ten displayed scores in that category. Studio percentages are for display. Exact past sessions cannot be reconstructed.

Enable recording separately in each browser under Recap or Settings. Off by default. This records future scene playback in the Stash web player. Pauses and periodic updates save progress. Closing the page may lose the last seconds. Turning it off stops new tracking in that browser and leaves existing data intact.

With the default installation path, the first write creates `config/discovery-sessions.sqlite3` outside the plugin folder. It holds a random session ID, scene ID, estimated start and update times, playback seconds and video duration. Anyone with access to Discovery on this instance can see combined summaries across browsers and profiles. Records older than 400 days expire on the next write. Clearing the browser cache or uninstalling leaves the journal on the server.

Choose 7, 30, 90, 365 or 400 days to rank by recorded playback time. At least one session starting in the window must reach 5 minutes or 80% for clips shorter than 5 minutes. All sessions in that window for qualifying scenes contribute time. Performers split the credit equally.



## Theme API

Check `window.StashDiscovery?.version === 1` in the browser. Listen for `stash-discovery:ready` if the theme starts first and for `stash-discovery:profile` to refresh on profile changes. The optional native grid is independent.

`await window.StashDiscovery.getSceneRecommendations(sceneId, {limit: 12, signal})` returns `{sceneId, similar, forYou}`. Both arrays contain only ordered `{id, score}` entries with string IDs. The limit accepts 1–48 per section. The AbortSignal is optional. Unavailable scenes or failed synchronization reject the request. Similarity and mixed scores have different scales. Lists exclude the current scene and never overlap. Personalized results require a positive score.

To replace the grid on one page, call `const release = window.StashDiscovery.claimScenePage(sceneId)` on mount. Abort the request and call `release()` on unmount or failure. A second theme cannot claim the same page.

## Local checks

Run `node --test tests/ranking.cjs tests/activity.cjs tests/weighted.cjs tests/mixed.cjs tests/rotation.cjs tests/wrapped.cjs tests/os.cjs tests/scene-api.cjs tests/native.cjs tests/indirect.cjs tests/combinations.cjs tests/strict.cjs` from the plugin directory with Node 20+.

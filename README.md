# Stash Discovery 0.9.8

[Français](fr/README.md)

Personalized Home carousels, similar scenes, weighted picks and a viewing recap for Stash. The native web player counts a play at five minutes, or 80% for shorter videos, when activity tracking is enabled. The optional session journal is shared across the instance and starts disabled.

## Never started only

Enabled by default for new and existing profiles. Uncheck it in **Settings** or **For you** to allow started scenes for that profile. Home, For you, similar scenes and both API v1 lists exclude scenes with a positive play count, playback duration or resume position, a last play date or any play history. Missing activity data can leave lists empty. Short lists never backfill with started scenes. Learning still uses the viewing thresholds.

Each sync refreshes the started flag before displaying results. The tab keeps one combination model in memory while effective frequencies and evidence stay identical. Clearing the cache also discards this model.

## Adaptive links and tag combinations

Under **Settings → Indirect preferences**, performer and studio links blend linear frequency with its square root as the source sample grows. A single scene keeps the original frequency. Caps and small sample adjustments still apply. Links to tags retain their previous calculation.

Enabled viewing, scene rating and O signals teach pairs and triples. A pair needs two distinct positive scenes and a triple needs three. Low ratings reduce evidence. Common tags carry less weight. On heavily tagged scenes, combination training considers up to twenty of the rarest recurring tags. Individual tag ranking still considers all eligible tags.

Only the strongest full match adds a bonus to a scene, capped by default at 0.3 points before category weighting. Similarity requires a combination shared by both scenes. **My tastes** displays the top ten combinations and **Why this scene?** shows the match. To restore v0.9.6 scoring, disable adaptive links and set combination weight to zero.

## Indirect preferences

Adjust four caps per profile in **Settings → Indirect preferences**. Performers influence tags at 25% and studios at 15%. Studios influence performers at 20% and tags at 20%. Set all four to zero to restore the previous scoring. **My tastes** displays the extra points. Home shelves, recommendations, weighted similarity and compatible themes use this signal.

Only the strongest explicit positive preference per performer or studio starts a link (local preference, weighted Stash heart or weighted individual rating). Bonuses never propagate again. Multiply that signal by the rate and the fraction of eligible source scenes associated with the target. Three extra scenes in the denominator reduce the influence of small samples. Eligible performers split credit for a studio scene. Tag bonuses are multiplied by the fraction of eligible library scenes without the tag. Aggregate contributions are capped per link and target. A recommendation receives only the strongest bonus per category. Exclusions remain in force.

## Stash favorites and ratings

Under **Settings → Profile weights**, adjust Stash favorites (10/10), performer ratings (8/10) and studio ratings (7/10). Zero disables a signal. Existing profile settings are preserved. **My tastes** shows individual contributions before category weights. **Why this scene?** lists matching feedback.

Each sync reads hearts on tags, performers and studios and ratings on performers and studios without writing those fields to the persistent cache. Use **Refresh** after editing Stash. A scene gets at most one heart bonus per category. A matching local preference replaces that heart bonus when it already contributes. Exclusions take priority. Eligible rated performers share one averaged score after conversion using the scene rating curve. Mixed mode includes explicit studio hearts and ratings. Tags mode stays limited to tags. Similarity weights shared and distinct features. Theme API results use the same rules.

## Similar scenes on scene pages

In **Discovery → Settings → Active profile**, enable **Show similar scenes on scene pages**. This option starts off and is saved per profile in this browser. Below the player and details, native cards load in groups of twelve. Choose **Show more** for the next group. The grid uses the same ranking as **Similar scenes**, including profile exclusions and the playback filter. The current scene never appears. Sync starts as the grid approaches the viewport.

## Ratings and O activity

In **Settings → Profile weights**, adjust scene ratings (8/10 by default) and O weight (0/10 by default) separately. Zero disables a signal. Both use shared Stash data independently of play learning. **My tastes** shows how many rated scenes have metadata.

Ratings above 50/100 favor the scene and matching features. Lower ratings reduce scores. Missing ratings and 50 are neutral. Three, four and five stars contribute 70%, 85% and 100% of the positive rating signal. Intermediate ratings are interpolated linearly between anchors. O totals are scaled by log(1 + total) relative to the category maximum after credit sharing. Wrapped keeps raw counts. Each O adds weight to tags and studio, with credit split among eligible performers. Exclusions take priority. Signal strength is bounded per category. Similar scenes use weighted intersection over weighted union. A low candidate rating can further reduce similarity. No overlap means no match. Direct ratings work even without metadata.

**Recap → O activity** shows records, three rankings, hourly and weekday habits, a calendar and monthly favorites. Choose a year for an annual O recap. With all dates selected the calendar and monthly leaders use the latest year with dated events. Uncheck the O option to leave these slides out of the full history recap. Journal periods exclude them. Pages advance after ten seconds except for the final card. The music button enables an optional local soundtrack.

Discovery reads scene counters and O dates directly from Stash. Insights is optional. O events never create plays. Undated counts appear only in overall totals and rankings. Dates use local time and weeks start on Monday. A streak can end today or yesterday. Ratings and O data stay in memory and are excluded from Discovery’s IndexedDB cache.

## Wrapped

See your favorite tags, performers and studios, watch time and changing tastes in an animated recap.

![Wrapped showing three rankings, watch time and changes in preferences](docs/wrapped-en.gif)

*Accelerated demo using 24 fictional scenes in an isolated Stash Docker instance.*

Open **Discovery → Recap → Play my recap**. Use arrow keys, horizontal swipes or buttons. Space pauses playback and Escape closes the recap. Reduced motion starts the recap paused.

Time and all three top tens follow the selected period. Stash history uses cumulative time and affinity scores. Journal windows use recorded time. The rhythm chart counts dated plays by UTC interval. Trends compare the two halves of the observed date range, showing up to four entries per category by peak share. Only plays with metadata for that category count toward its denominator. Performers split credit equally. Each tag gets full credit.

Historical dates are estimates using up to three recent dates per scene capped by qualifying play count. Journal dates use qualifying sessions. Comparisons without data on both sides are omitted.

## Theme API

Check `window.StashDiscovery?.version === 1` in the browser. Listen for `stash-discovery:ready` if the theme starts first and for `stash-discovery:profile` to refresh on profile changes. The optional native grid is independent.

`await window.StashDiscovery.getSceneRecommendations(sceneId, {limit: 12, signal})` returns `{sceneId, similar, forYou}`. Both arrays contain only ordered `{id, score}` entries with string IDs. The limit accepts 1–48 per section. The AbortSignal is optional. Unavailable scenes or failed synchronization reject the request. Similarity and mixed scores have different scales. Lists exclude the current scene and never overlap. Personalized results require a positive score.

To replace the grid on one page, call `const release = window.StashDiscovery.claimScenePage(sceneId)` on mount. Abort the request and call `release()` on unmount or failure. A second theme cannot claim the same page.

## Install or update

1. In **Settings → Plugins → Available Plugins**, add the **NewLouwa** source once. Keep the existing local path if the source is already configured.

   `https://newlouwa.github.io/Stash-Plugins/index.yml`

2. Select **Stash Discovery** and install. For updates, check for updates from the same source and select Discovery.
3. Refresh the browser and open **Discovery** in the category grid. Choose **Français** under **Language** if desired.

**Manual fallback** — Extract [discovery-0.9.8.zip](https://github.com/NewLouwa/StashDiscovery/releases/download/v0.9.8/discovery-0.9.8.zip) directly into `config/plugins/discovery/`, reload plugins and refresh the browser. To switch from a manual installation to the package manager, back up and move the manual folder outside the plugin directory first. Keep the journal in place. Use the same plugin ID and avoid duplicate copies.

Session recording requires `python3` with the standard sqlite3 module on the Stash server. Both were included in the tested official Stash v0.32.1 Docker image. Recording is off by default.

![Discovery Recap with fictional data from an isolated Docker instance](docs/recap-en.png)

## Rotation and play counts

The four home carousels share a weighted draw without replacement by scene ID. Within the same playback and match priority, scenes missing from the previous screen come first. Restrictive filters can shorten rows or cause repeats across loads. The tab keeps the last picked IDs in session storage for rotation and View All. Clearing the cache also clears them in this tab.

In Stash 0.32.1's native web player with activity tracking enabled, Discovery replaces the automatic percentage threshold with 80% of the duration for videos shorter than five minutes and 300 seconds for all others, including unknown durations. The native player measures elapsed playback in whole seconds. A two-minute video qualifies at 96 seconds. Elapsed time and resume points still save below the threshold. Pausing preserves elapsed time, seeking adds none and a new session starts at zero. Only one play counts per session. Disabled tracking stays disabled. Other clients, external players and manual counts are outside this rule. Verify player compatibility after upgrading Stash.

For ranking and filters the estimated play count is limited by both the Stash count and the number of complete threshold intervals in accumulated time. Either missing time or zero plays gives no signal. This cannot recover individual historical session lengths. Existing history is untouched.

## Ranking modes

Four carousels appear on Home. The first always combines weighted tags and performers across the library without a selection. It prioritizes unseen positive matches. With no matches it offers eligible videos to explore. View All keeps that order without changing your profile. The selector below controls the remaining three carousels by genre, performer and studio.

In Discovery, **Recommendations** filters by title or ID. Expand Why this scene? for match reasons. **Similar scenes** compares a reference video. **My tastes** displays top ten weights and gender controls. **Settings** groups profiles, ranking weights, favorites, exclusions and cache controls.

- **Mixed** is the default, including after upgrading a profile with no saved mode. It combines all eligible tags and performers using your profile weights.
- **Weighted tags** uses all eligible tags for history. Preferred tags still add points.
- **Classic** scores all enabled categories including studios, as in 0.4.3. Similarity always uses the separate metadata comparison below.

View weight is adjustable per profile and defaults to 5/10. All eligible entries contribute. Only the displayed top tens are limited. Performers split credit. Excluded scenes contribute nothing. Within each category and signal, divide by the largest absolute value and multiply by the profile weight divided by ten. Ratings use v / (1 + |v|) after aggregation and O uses log(1 + total). Views include coverage and recency. Each carousel ranks groups by the sum of all active signals after manual favorites.

In Discovery, open **My tastes** to see the lists or ignore any combination of Stash gender values. No gender is ignored initially. Unknown is a separate option. Ignored performers receive no weight in ranking, similarity or performer selection. They remain searchable and their scenes remain eligible. Explicit exclusions still block scenes. Gender metadata is read from Stash and stored with the local dictionary.

## Home recommendations

Use the Stash carousel’s side arrows or swipe on a touchscreen. **View All** opens Discovery filtered to the selected genre, performer or studio. **Clear filter** returns to the full list. Native controls follow the Stash interface language.

Both the widget and the Discovery page use Stash's native SceneCard and fetch card metadata for the displayed results through the Stash Apollo client. Card actions, previews and visible details follow the installed Stash interface. The Discovery page keeps match explanations and the similarity button below each card. Tested with Stash 0.32.1.

The widget above the native home sections uses the active Discovery profile. The **By genre** carousel (scene tags) appears above **By performer**. Each has its own search, selection and arrows. Search the eligible names and select a chip. Up to 12 groups are shown at once. Preferred groups come first, then viewing affinity when enabled, then group size. The shelf offers up to 12 ranked videos in Stash’s native carousel, prioritizing those with neither a play count nor recorded time. The link opens the native scene. Use Discovery to change profiles, preferences, exclusions or learning. Counters are shared across profiles.

## How viewing affects ranking

See [Stash activity tracking](https://docs.stashapp.cc/in-app-manual/interface/#activity-tracking) for the underlying settings.

Estimated average watched fraction = cumulative seconds / (first file duration × max(1, play count)), capped at 100%. Stash does not expose unique watched segments or a duration for each counted play here. Repeats, partial views, manual counts and multiple files may skew this estimate. Resume position is ignored.

| Estimated fraction | Contribution | Age of each dated play | Multiplier |
|---|---:|---|---:|
| Under 5% | 0 | Under 7 days | 1 |
| 5 to under 20% | 0.1 | 7 to under 30 days | 0.85 |
| 20 to under 50% | 0.4 | 30 to under 90 days | 0.65 |
| 50 to under 80% | 0.8 | 90 to under 180 days | 0.45 |
| 80% or more | 1 | 180 days or more | 0.25 |

The two scales apply independently. Multiply the contribution by the sum of age multipliers for up to three recent plays. Missing dates get no decay. Turn off **Learn from viewing** to remove these contributions. Similarity still uses metadata only.

## Profiles and ranking

Existing 0.1 profiles keep their saved settings. **Profile weights** applies to both modes. Defaults are tags 5, performers 3 and studios 2. Set a weight from 0 to 10 or reset the current profile. Zero turns off scoring for that category. Exclusions always apply, even at zero. With everything off, recommendations tie and there are no similar scenes.

Open **Preferences and exclusions**, choose a category and search by name. Up to 100 matches appear at a time. Prefer or exclude individual entries. The cards list matches by category and distinguish your choices from playback signals.

- **Classic** gives four points per preferred match. With play history on, each scene contributes up to three plays to each of its tags, performers and studio. Within each category, divide each total by the category maximum and sum the matching values, capped at the view weight divided by ten per category. Multiply each category score by its weight, sum and divide by five. A played scene may influence its own score. **Never started only** preserves learning signals.
- **Similar to** accepts a title or ID search (first 100 results). You can also choose **More like this**. For each enabled category present on the source, divide the combined weight of shared entries by the combined weight of distinct entries across both scenes. The displayed percentage is the weighted mean. A missing candidate category scores zero. Exclude the source and scenes without overlap. Preferences and playback do not boost similarity. Exclusions and zero-play filtering still apply.
- **Surprise me** draws with weight 1 + score and avoids immediate repeats when possible.

## Local cache

After checking Stash access, Discovery updates the IndexedDB snapshot before showing results. **Refresh** repeats this check. Each sync reads a compact list of all scene IDs, timestamps and play counts, plus tag, performer and studio names. Only new or changed scene details are fetched in batches of 500. Missing IDs are removed. Counter changes do not require a new timestamp. A changed snapshot is written as a single transaction. If storage fails the results remain usable for this session.

**Rebuild cache** forces a fresh download. Use it after restoring a database or changing associations or filenames without changing scene timestamps. If the library changes mid-sync, refresh again. If sync fails, retry before browsing.

**Clear cache** removes the snapshot, leaving preferences intact. The browser stores scene titles or fallback filenames, IDs, timestamps, relationships, names and play counts locally. No video or thumbnail files are stored by the plugin. Discovery profiles in the same browser profile share this data for this site and base path. Clear it before switching users or uninstalling. Remove the stash-discovery.v1 local storage entry separately to reset profiles. Library sync is read-only. Recap uses Stash plugin operations for session summaries and optional recording.

## Recap

Historical rankings use cumulative Stash history before profile preferences. Each percentage is a share of the ten displayed scores in that category. Studio percentages are for display. Exact past sessions cannot be reconstructed.

Enable recording separately in each browser under Recap or Settings. Off by default. This records future scene playback in the Stash web player. Pauses and periodic updates save progress. Closing the page may lose the last seconds. Turning it off stops new tracking in that browser and leaves existing data intact.

With the default installation path, the first write creates `config/discovery-sessions.sqlite3` outside the plugin folder. It holds a random session ID, scene ID, estimated start and update times, playback seconds and video duration. Anyone with access to Discovery on this instance can see combined summaries across browsers and profiles. Records older than 400 days expire on the next write. Clearing the browser cache or uninstalling leaves the journal on the server.

Choose 7, 30, 90, 365 or 400 days to rank by recorded playback time. At least one session starting in the window must reach 5 minutes or 80% for clips shorter than 5 minutes. All sessions in that window for qualifying scenes contribute time. Performers split the credit equally.

Version 0.4 rebuilds old snapshots once. Home and Discovery sync cumulative playback and play dates. Queries read play history. The cache retains the latest three dates per scene, first file duration and accumulated seconds even with learning off.

## Local checks

Three synthetic videos for playback, home filters, search, French, native sections and 390 px layout. Separately tested the Discovery page in Edge with Stash 0.32.1 and 100,000 metadata-only SQLite scenes over real GraphQL. Cold load 20.01 s. Two warm opens showed cards in 1.09 and 0.90 s and completed syncing in 7.60 and 6.87 s. Adding, removing, editing a title, renaming a tag and recording a play required two detail records. Playback tests ran on the same machine concurrently. Other servers may differ.

Run `node --test tests/ranking.cjs tests/activity.cjs tests/weighted.cjs tests/mixed.cjs tests/rotation.cjs tests/wrapped.cjs tests/os.cjs tests/scene-api.cjs tests/native.cjs tests/indirect.cjs tests/combinations.cjs tests/strict.cjs` from the plugin directory with Node 20+.

# Stash Discovery

[Français](fr/README.md) · [Release 0.9.9](https://github.com/NewLouwa/StashDiscovery/releases/tag/v0.9.9) · [Advanced guide and API](REFERENCE.md)

**Find a scene you’ve never started.** Discovery adds four carousels to Stash Home. The first blends your favorite tags and performers. The other three let you explore a genre, performer or studio. Each scene appears only once across the four rows.

![Discovery Recap showing watch time and ranked tags, performers and studios](docs/recap-en.png)

*Seven fictional scenes in an isolated Stash Docker instance. Recap summarizes shared history before profile filters.*

## Install or update

1. In **Settings → Plugins → Available Plugins**, add the **NewLouwa** source once. Keep the existing local path if the source is already configured.

   <https://newlouwa.github.io/Stash-Plugins/index.yml>

2. Select **Stash Discovery** and install. For updates, check for updates from the same source and select Discovery.
3. Refresh the browser and open **Discovery** in the category grid. Choose **Français** under **Language** if desired.

**Manual fallback** — Extract [discovery-0.9.9.zip](https://github.com/NewLouwa/StashDiscovery/releases/download/v0.9.9/discovery-0.9.9.zip) directly into `config/plugins/discovery/`, reload plugins and refresh the browser. To switch from a manual installation to the package manager, back up and move the manual folder outside the plugin directory first. Keep the journal in place. Use the same plugin ID and avoid duplicate copies.

Session recording requires `python3` with the standard sqlite3 module on the Stash server. Both were included in the tested official Stash v0.32.1 Docker image. Recording is off by default.

## Try one tag

1. In **Settings → Preferences and exclusions**, choose **Tags**. Find a tag on several scenes, such as “Ocean”, and select **Prefer**.
2. Open **Recommendations** and expand **Why this scene?** under a matching card. Look for the tags and favorites that contributed to its score.
3. Choose **More like this** under that card to explore related scenes. Return to Settings and choose **Neutral** to undo your preference.

![Recommendations with Why this scene expanded below the first card and all thumbnails masked](docs/recommendations-en.png)

*Example using twelve fictional scenes in an isolated Stash Docker instance. The expanded panel shows how the Ocean tag contributes to the recommendation.*

To hide explanations, uncheck **Show “Why this scene?”** under **Settings → Active profile**. This option starts enabled. Each profile can change it independently without affecting ranking or the **More like this** button.

## Four carousels on Home

![Four Discovery carousels with masked thumbnails, from mixed picks to the Ocean, Alex Lane and Atlas selections](docs/home-en.png)

*With 72 fictional scenes in an isolated Stash Docker instance, the first carousel blends tags and performers. The next three show the Ocean tag, performer Alex Lane and studio Atlas. Diagonal stripes mask the thumbnails for this demo.*

Use the side arrows to browse the cards. Pick another name above a row to change its selection.

## Similar scenes below the player

In **Settings**, enable **Show similar scenes on scene pages** for the active profile. Open a scene and scroll below the player.

![Twelve similar scenes on a Stash scene page with masked thumbnails and a Show more button](docs/similar-en.png)

*Twelve suggestions from 32 fictional scenes in an isolated Stash Docker instance. The current scene is excluded. Diagonal stripes mask the thumbnails for this demo. Choose **Show more** to load the next batch.*

## Tune your results

![Discovery Settings showing the active profile, signal weights and indirect preferences](docs/settings-en.png)

*This demo profile has similar scenes enabled and **Never started only** checked.*

| Goal | What to change |
| --- | --- |
| Include scenes you’ve started | Uncheck **Never started only** for the active profile. |
| Understand the scores | Open **My tastes**. Rankings show ten entries, but every eligible entry contributes. |
| Adjust the signals | Scene ratings start at 8/10, views at 5/10 and O activity at 0/10. Zero disables a signal. |
| Get suggestions below the player | Enable **Show similar scenes on scene pages** in **Settings**. |

**A scene can disappear before it counts as a play.** By default, even for existing profiles, a positive resume position, elapsed time or play count, a last play date or any play history excludes a scene. Strict mode never fills a short row with started scenes.

With Stash activity tracking enabled, Discovery changes the native web player’s automatic play threshold to five minutes or 80% for shorter videos. A two-minute clip qualifies after 96 seconds. External players may count differently.

## My tastes

![My tastes showing ratings, indirect preferences and viewing scores for tags, performers and studios](docs/tastes-en.png)

*The same fictional library has 24 rated scenes. Forest, Sam River and Atlas lead the three viewing score columns at the bottom. Expand favorites and ratings near the top to see their separate contributions.*

## Wrapped

Open **Recap → Play my recap**. Use the arrow keys to move between slides, Space to pause and Escape to close. Music is optional.

![Animated recap showing rankings and changes in preferences over time](docs/wrapped-en.gif)

*Accelerated demo using 24 fictional scenes in an isolated Stash Docker instance.*

Preferences are local to the browser. Stash history is shared. The optional journal combines sessions on the server from browsers that opt in. Discovery users can see combined summaries. Turning recording off keeps existing records.

## Troubleshooting

- **Empty row** — Check exclusions and activity data. Strict mode hides scenes when it cannot verify that they are unplayed.
- **Missing rating or play** — Click **Refresh**. After a database restore, rebuild the cache in **Settings**.
- **Incomplete recap** — Stash provides totals and dates. The journal cannot reconstruct sessions from before recording began.

The 0.9.9 ZIP was tested in an isolated Stash 0.32.1 Docker container. See the [advanced guide](REFERENCE.md) for scoring, storage and the theme API. The repository has no license file at version 0.9.9.

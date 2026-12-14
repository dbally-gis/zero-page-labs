# Slideways Open Road

The desktop game is published at [Zero Page Labs](https://zeropagelabs.com/experiments/slideways-open-road/). Start future work from current main. The older review checkout has outdated menus.

## Release checks

Run from the repository root. For a local preview use an existing esbuild binary. Replace the sample output path if needed.

```sh
node --test --test-concurrency=4 execution/test_open_road*.mjs execution/test_experiments.mjs
python3 -m unittest execution.test_generate_open_road_impact
python3 execution/build_site.py
python3 execution/verify_site.py --deep
python3 execution/build_open_road.py /tmp/Open-Road.html --esbuild ../bandcraft/node_modules/.bin/esbuild
```

In Safari, try parallel parking, leave the practice area, watch the replay, return to the report and press R. Try again repeats the setup. New gap changes it. In a mock exam R restarts the entire exam. Press ? during a drive to see its key assignments.

## Offline review

Use `python3 execution/build_habitat.py /tmp/Habitat.html --esbuild ../bandcraft/node_modules/.bin/esbuild` for the Cedar County environment comparison. Its entry files live under execution/open_road_review to keep it out of the public site.

The shipped audio is in witness-takes.mjs. The optional generate_open_road_impact.py tool needs FFmpeg, the workspace generator and esbuild. It reuses saved originals and may incur ElevenLabs charges for missing takes. It rewrites the embedded module. Run it only for an authorized sound revision. Ordinary builds and tests need no paid requests.

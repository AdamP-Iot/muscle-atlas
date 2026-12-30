# Muscle Atlas

A 3D map of the human body along with all muscle groups and how to properly train them.

This site was made as a utility site for my friends who struggled with how to train certain parts.

So therefore I made this website that maybe in the future could be on the same level as for example Musclewiki. 

But it is still a small project :D 

(I am not a certified gym trainer, therefore this site is made with the support of AI and personal research on this topic)

## Running it

```
npm install
npm run dev      # http://localhost:5173, reloads on save
npm start        # production build with the same security headers as Vercel
npm run typecheck
```

The visit counter needs `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis). `STATS_TOKEN` opens the page at `#/stats`.

## Where the 3D body comes from

`public/model/body.glb` is built from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html), © The Database Center for Life Science, licensed under [CC Attribution-Share Alike 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). I simplified the meshes, merged them by muscle and opened the tendon sheet over the abs. Ray casting then worked out how much light reaches each point, which is stored in the vertex colours. The model, the pictures in `public/model/exercises` and `public/model/groups` and the traced map in `src/body/shapes.ts` are shared under the same licence. The code is MIT.

To rebuild them, see the notes at the top of `tools/build_model.py`, `tools/bake_shade.py` and `tools/pictures.py` (the pictures are drawn with Blender), then run `tools/trace`.

The exercise videos belong to their authors and play from YouTube.

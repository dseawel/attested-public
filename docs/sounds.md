# Background sounds

The sounds that can play quietly under the reading (piano, guitar, singing bowls, chant, morning, evening, sea, rain, vinyl) are recordings from Pixabay, Freesound (CC0) and the public domain. They are hosted with the rest of the audio at `https://audio.attested.study/ambience/`, not kept here, because some of their licenses don't allow passing the files along on their own. To run your own copy of Attested, put your own files at the same paths and change `AMBIENCE_BASE` in `src/data/books.js`.

Known sources:

- Bowls: "Crystal Singing Bowl" by twowolvesreiki, Pixabay no. 281251.
- Vinyl: "Vinyl Crackle (Real)" from freesound_community, Pixabay no. 69409.

How the files are made, with ffmpeg:

- **sounds/** (rain, sea, morning, evening, vinyl, bowls): up to 4 minutes, with the end crossfaded into the start so the loop has no seam; 64 kbps stereo.
- **music/** (chant, piano, guitar): the whole piece, faded in and out with 3 seconds of quiet after; 96 kbps stereo.
- Levels sit far under the narration (about −22 LUFS): music about −45 LUFS (piano and guitar −42.5), sounds about −48 (bowls −47), vinyl about −55. The quiet has to be in the files, because iPhones ignore a page's volume setting.

When the files change, bump `V` in `src/lib/ambience.js` so browsers fetch them fresh.

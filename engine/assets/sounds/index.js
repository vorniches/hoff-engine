/**
 * Sound library for story playback. Every file is a Freesound high-quality preview of a sound released
 * under Creative Commons 0 (public domain dedication); `source` records where it came from.
 * `gain` levels the files against each other; `slices` ([start, duration] in seconds) cut one-shots out of
 * longer recordings; `start`/`duration` trim a file; `peak` is the loudest moment of a pass-by and
 * `stopAt` the moment a vehicle stops, both relative to the playable part; `ref` is how far (metres) a
 * positioned sound keeps its full level.
 */
const url=file=>new URL(`./${file}`,import.meta.url).href;
export const SOUND_LIBRARY=Object.freeze({
 'amb-traffic':{url:url('amb-traffic.mp3'),"gain": 1.0, "loop": true, "source": {"id": 36734, "title": "citystreet3.wav", "author": "moxobna", "url": "https://freesound.org/people/moxobna/sounds/36734/", "license": "CC0 1.0"}},
 'amb-birds':{url:url('amb-birds.mp3'),"gain": 6.0, "loop": true, "source": {"id": 345852, "title": "Spring Birds Loop with Low-Cut (New Jersey)", "author": "hargissssound", "url": "https://freesound.org/people/hargissssound/sounds/345852/", "license": "CC0 1.0"}},
 'amb-neighborhood':{url:url('amb-neighborhood.mp3'),"gain": 1.2, "loop": true, "source": {"id": 268134, "title": "Neighborhood Ambiance.wav", "author": "Derek.Shimo", "url": "https://freesound.org/people/Derek.Shimo/sounds/268134/", "license": "CC0 1.0"}},
 'footstep':{url:url('steps-pavement.mp3'),"gain": 1.6, "slices": [[1.59, 0.3], [3.09, 0.3], [9.91, 0.3], [10.41, 0.3], [11.14, 0.3], [12.16, 0.3], [16.69, 0.3], [26.22, 0.3], [29.83, 0.3], [37.53, 0.3], [38.2, 0.3], [38.92, 0.3]], "source": {"id": 244310, "title": "Walking on pavement.wav", "author": "JohnsonBrandEditing", "url": "https://freesound.org/people/JohnsonBrandEditing/sounds/244310/", "license": "CC0 1.0"}},
 'truck-pass':{ref:14,url:url('truck-pass.mp3'),"gain": 0.9, "peak": 3.79, "source": {"id": 443322, "title": "Diesel Drive by #1 MZ000004.wav", "author": "DAVESTALKER", "url": "https://freesound.org/people/DAVESTALKER/sounds/443322/", "license": "CC0 1.0"}},
 'car-arrive':{ref:12,url:url('car-arrive.mp3'),"gain": 8.0, "start": 12.0, "duration": 6.5, "stopAt": 3.6, "source": {"id": 508901, "title": "Car Arriving and Parking (drive up, short idle, and engine off)", "author": "ahriik", "url": "https://freesound.org/people/ahriik/sounds/508901/", "license": "CC0 1.0"}},
 'box-drop':{url:url('box-drop.mp3'),"gain": 1.2, "source": {"id": 500283, "title": "Box Falling Down", "author": "danlucaz", "url": "https://freesound.org/people/danlucaz/sounds/500283/", "license": "CC0 1.0"}},
 'box-open':{url:url('box-open.mp3'),"gain": 2.0, "start": 0.2, "duration": 0.8, "source": {"id": 364740, "title": "open-cardboard-box-compartment.wav", "author": "newagesoup", "url": "https://freesound.org/people/newagesoup/sounds/364740/", "license": "CC0 1.0"}},
 'latch':{url:url('latch.mp3'),"gain": 2.5, "slices": [[0.57, 0.4], [2.23, 0.4], [4.43, 0.4], [6.22, 0.4], [8.15, 0.4], [9.73, 0.4], [11.29, 0.4]], "source": {"id": 545521, "title": "briefcase latch open close click.wav", "author": "rsellick", "url": "https://freesound.org/people/rsellick/sounds/545521/", "license": "CC0 1.0"}},
 'typing':{url:url('typing.mp3'),"gain": 2.0, "loop": true, "source": {"id": 448209, "title": "Keyboard Typing", "author": "florianreichelt", "url": "https://freesound.org/people/florianreichelt/sounds/448209/", "license": "CC0 1.0"}},
 'data-beeps':{ref:3,url:url('data-beeps.mp3'),"gain": 2.0, "loop": true, "source": {"id": 125400, "title": "Digital Data Beeps.aif", "author": "jasonLON", "url": "https://freesound.org/people/jasonLON/sounds/125400/", "license": "CC0 1.0"}},
 'click':{url:url('click.mp3'),"gain": 3.0, "start": 0.35, "duration": 0.35, "source": {"id": 678248, "title": "Mouse Click Sound.mp3", "author": "Pixeliota", "url": "https://freesound.org/people/Pixeliota/sounds/678248/", "license": "CC0 1.0"}},
 'sparks':{url:url('sparks.mp3'),"gain": 4.0, "loop": true, "start": 0.0, "duration": 11.4, "source": {"id": 396470, "title": "Electric Sparks.wav", "author": "kev_durr", "url": "https://freesound.org/people/kev_durr/sounds/396470/", "license": "CC0 1.0"}},
 'error-buzzer':{ref:5,url:url('error-buzzer.mp3'),"gain": 1.2, "source": {"id": 493163, "title": "Buzzer sounds (Wrong answer / Error)", "author": "Breviceps", "url": "https://freesound.org/people/Breviceps/sounds/493163/", "license": "CC0 1.0"}},
 'megaphone-feedback':{ref:8,url:url('megaphone-feedback.mp3'),"gain": 1.0, "start": 2.4, "duration": 2.4, "source": {"id": 326071, "title": "Megaphone feedback.wav", "author": "deleted_user_2104797", "url": "https://freesound.org/people/deleted_user_2104797/sounds/326071/", "license": "CC0 1.0"}},
 'chime':{url:url('chime.mp3'),"gain": 1.5, "source": {"id": 380482, "title": "Chime Notification", "author": "Jofae", "url": "https://freesound.org/people/Jofae/sounds/380482/", "license": "CC0 1.0"}},
 'face-slap':{url:url('face-slap.mp3'),"gain": 0.5, "slices": [[3.75, 0.6], [5.65, 0.6], [7.48, 0.6], [10.22, 0.6], [11.48, 0.6]], "source": {"id": 161042, "title": "Face Slap", "author": "jmmcdona04", "url": "https://freesound.org/people/jmmcdona04/sounds/161042/", "license": "CC0 1.0"}},
 'dog-distant':{url:url('dog-distant.mp3'),"gain": 4.0, "start": 0.8, "duration": 4.6, "source": {"id": 54545, "title": "distant_dog.wav", "author": "Heigh-hoo", "url": "https://freesound.org/people/Heigh-hoo/sounds/54545/", "license": "CC0 1.0"}},
});

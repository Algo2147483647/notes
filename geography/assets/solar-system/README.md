# Sun-Earth-Moon Reference Frame Lab

Open `index.html` in a modern browser. No server or internet connection is required. Keep `app.js`, `style.css`, and `vendor` alongside it.

## Controls

- Reference frame and Reference body select the view. Global returns to the overview.
- Left-drag rotates, right-drag pans, and scrolling zooms. In surface mode, drag to look around and scroll to adjust the field of view.
- Frames: global; body-centered with fixed axes; body-fixed with rotating axes; surface with East, North, Up axes.
- Parameters use km, seconds, and degrees. Negative periods reverse rotation. Parameters are saved in this browser.
- Time changes only through signed-second input or the slider. The slider has a movable window of approximately two years.

## Geometry and defaults

The Sun is fixed at the origin by default. Global XY is the ecliptic plane; X points toward the vernal equinox and Z toward the north ecliptic pole. Spin-axis tilt is measured from +Z. Azimuth runs from +X toward +Y. Body orientation is Rz(azimuth) Ry(tilt) Rz(rotation phase). Zero longitude follows local +X.

Orbit orientation is Rz(ascending node) Rx(inclination). Orbital phase is measured from the ascending-node direction. The orbital center follows its parent, but the orbital plane does not follow the parent's spin.

Epoch: J2000, 2000-01-01 12:00 TT. Radii and sidereal periods follow [NASA Planetary Fact Sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/). Initial angles approximate the epoch. Spherical bodies, circular orbits, and fixed spin axes are not suitable for precise ephemerides or eclipse predictions. The Sun uses one uniform rotation period.

## Visibility colors

The interface and scene use a pure-white background. Visibility uses additive RGB primaries: Sun = red (#FF0000), Earth = green (#00FF00), Moon = blue (#0000FF). Overlaps produce yellow, magenta, or cyan; black means neither other body is visible. Grid overlays are separate from visibility colors.

Visibility does not require the target to be illuminated. Each target disk uses 49 sightlines to account for the local horizon and occlusion by the third body. Thin visible slivers may be missed and boundaries have sampling error. Atmospheric refraction is not modeled.

Sizes and distances use true scale. Surface mode displays a light-gray local ground plane.

Uses local Three.js 0.160.1 under the MIT license; see `vendor/LICENSE-three.txt`.

## Sidebar layout

Observation controls are on the left. Time, display, and body settings are on the right, which can be collapsed with the corner button. The UI uses serif mathematical typography, white surfaces, and thin rules. The global XYZ axis helper has been removed.

## Ground view

Choose Ground view (ENU) under Reference frame and enter signed longitude and latitude. E/W and N/S indicators show the location. The camera stays at that surface point. Left-drag looks around with sensitivity adjusted to the field of view; the wheel changes the field of view. Right-drag does not translate the ground observer. The view remains upright, with elevation limited to +/-89.9 degrees.

Azimuth runs clockwise from north (0 degrees) through east (90 degrees). Elevation is measured from the local horizon. A compass and horizon direction labels remain available. At the poles, the entered longitude defines the local orientation.

The sky is white and the ground is a soft gray-beige. A screen-space horizon mask hides all rendered geometry below the local horizontal plane, including partial bodies and orbit lines, without large-distance plane precision issues. Location changes preserve the local viewing direction.

## Time formats

Format switches between Seconds (s) since J2000 and Date & time (TT). Zero seconds is 2000-01-01 12:00:00 TT. Calendar fields use the model's TT scale and do not apply the computer's local timezone or UTC-to-TT conversion. Dates support years 0001-9999 and millisecond precision; the seconds field remains available outside this calendar range. Input and slider synchronize both formats. Time does not advance automatically.

Ground-view vertical field of view ranges from 1 to 300 degrees. Up to 110 degrees it uses perspective rendering. Wider views continuously compress angles with a radial fisheye projection, using a cubemap of the surrounding scene. The ground mask and direction labels use the same projection. Projection samples at or beyond the antipodal direction are left white; wide-angle edges distort by design.

Orbit paths use the same RGB colors as the visibility legend: Sun red, Earth green, Moon blue. The fixed Sun has no path in the global frame, but has a relative path in moving local frames.


## Orbits: motion in the selected reference frame

All paths cover the interval from the current Time to Time + Time span. The default span is 1 day; units can be seconds, hours, or days. Changing units preserves the duration. Sun, Earth, and Moon each have a checkbox, plus an eye-icon visibility toggle beside the Orbits heading. There is no playback or separate trajectory mode.

For every sampled instant tau, the position is R(tau)^T [r(tau) - origin(tau)]. Both the origin and orientation are evaluated at that sampled instant, including body spin and the surface observation point. Global paths include parent motion; the Moon therefore follows its combined Earth-and-Sun motion. Body-centered and body-fixed frames keep their reference body stationary. Stationary paths are suppressed.

The global frame uses the orbit icon; the body-centered frame uses the globe icon. The body-fixed and ground-view icons retain their mappings.

Sampling uses period-aware initial intervals plus adaptive curvature refinement. Excessively long or sharply changing intervals produce a request to shorten the span rather than silently drawing an under-sampled path. Time, duration, body parameters, reference frame/body, and observation coordinates invalidate the sample cache; camera motion reuses it.

Ground paths represent angular sky directions. They are drawn at display resolution using the same perspective/fisheye mapping as the scene; invalid projection boundaries break the lines. The ground mask hides everything below the local horizon. Paths are time annotations, not physical objects, and are drawn over the current sky bodies.

Validation covered a stationary Sun in the global frame, a stationary Earth and closed Moon cycle in the Earth-centered frame, pointwise agreement with time-dependent body-frame transforms, red solar paths and a hidden Earth path in ground view, and reuse of samples during camera motion. The underlying circular motion, approximate epoch orientations, and 49-ray visibility limitations still apply.


The page opens at the current instant and does not advance automatically. Initialization converts the computer UTC clock to TT using TAI-UTC = 37 seconds (IERS Bulletin C 72) plus TT-TAI = 32.184 seconds. See https://datacenter.iers.org/data/html/bulletinc-072.html ; update the initialization offset if a future leap second changes TAI-UTC. Calendar editing still uses TT, as labeled.

The English date/time text fields use YYYY-MM-DD and HH:mm:ss.SSS independently of the browser language. Look shortcuts and all Reset controls are removed. The left observation sidebar and its controls are transparent and borderless over the scene. The former upper-left scene caption is removed.


## Calendar time zones

The selector beside Time offers TT and every whole-hour offset from UTC-12 through UTC+14. The default is UTC+8 and the selected zone is remembered in this browser. Switching zones leaves the underlying TT instant and celestial positions unchanged; editing date/time interprets the fields in the chosen zone. Now selects the current instant in either calendar or seconds mode.

UTC/TT conversion uses the post-1972 leap-second history from https://data.iana.org/time-zones/tzdb/leap-seconds.list (IERS Bulletin C 72). For future dates the last known offset is retained. Dates before 1972 and the leap-second instant itself require TT display. Fixed UTC offsets do not apply daylight-saving adjustments. Internal seconds remain relative to J2000 TT.

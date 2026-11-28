# A View's outline draws under its children

![Build](https://github.com/YevheniiKotyrlo/rn-outline-under-children/workflows/Pre%20Merge%20Checks/badge.svg)

React Native 0.90.0-nightly-20261128-32260ddbe, from the [React Native reproducer template](https://github.com/react-native-community/reproducer-react-native). `App.tsx` renders two light blue 100x100 Views, each with `outlineWidth: 8`, `outlineColor: '#0000ff'` and `outlineOffset: -16`, so a blue ring 8 to 16 points inside the box:

1. holding a pink child View that fills it;
2. holding nothing.

## Steps

By hand, on an Android device:

1. Build and install the release APK: `cd ReproducerApp && yarn install && cd android && ./gradlew assembleRelease && adb install -r app/build/outputs/apk/release/app-release.apk`.
2. Open the app. The second View shows the blue ring; the first shows only its pink child, the ring hidden under it.

Scripted: `./reproduce.sh`, with one Android device attached, builds and installs the app, takes a screenshot, and reads the colour 12 points inside each View's left edge, where the ring is, and at its centre. It exits 1 while the ring shows on the empty View and the child's pink shows where the ring is on the other, 0 once the ring draws over the child, and 2 when a step fails. The screenshot lands in `screenshot.png`.

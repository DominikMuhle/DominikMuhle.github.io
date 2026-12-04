---
layout: publications
permalink: /publications/orthoslam/
external_link: https://tum-vision.github.io/OrthoSLAM/
date: 2026_12_04 # determines sorting just take the date of the first publication as YYYY_MM_DD
image: assets/teaser.svg

title: "OrthoSLAM: Aerial Localization and Mapping without a Surface Model"
venue: arXiv, 2026
authors:
  - name: oussemadhaouadi
    affiliations: "1,2"
    equal_contribution: True
  - name: dominikmuhle
    affiliations: "1,2"
    equal_contribution: True
  - name: nickhuebner
    affiliations: "1"
  - name: markusgross
    affiliations: "1,2"
  - name: danielcremers
    affiliations: "1,2"

affiliations:
  - name: tum
    length: short
  - name: mcml
    length: long


description: "OrthoSLAM localizes a UAV in 6-DoF using only an orthophoto as the reference map, without a digital surface model. Its sliding-window bundle adjustment back end, OrthoBA, jointly estimates georeferenced camera poses and landmark heights, and uses inertial and relative altitude measurements to constrain orientation and vertical drift."


links:
    - name: Project Page
      link: https://tum-vision.github.io/OrthoSLAM/
    - name: Paper
      link: https://arxiv.org/abs/2612.04261
      style: "bi bi-file-earmark-richtext"
    - name: Code
      link: https://github.com/tum-vision/OrthoSLAM
      style: "bi bi-github"

citation: '@misc{dhaouadiOrthoslam,
  title={{OrthoSLAM}: Aerial Localization and Mapping without a Surface Model},
  author={Dhaouadi, Oussema and Muhle, Dominik and H{\"u}bner, Nick Alexander and Gross, Markus and Cremers, Daniel},
  year={2026},
  eprint={2612.04261},
  archivePrefix={arXiv},
  primaryClass={cs.CV}
}'
---

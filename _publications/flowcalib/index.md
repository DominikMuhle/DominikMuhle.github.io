---
layout: publications
permalink: /publications/flowcalib/
date: 2026_12_01 # determines sorting just take the date of the first publication as YYYY_MM_DD
image: assets/denoise.gif
image_mouseover: assets/predictions.gif

title: "FlowCalib: Flow Matching for Single-View Camera Calibration"
venue: 3DV, 2027
authors:
  - name: nourihilscher
    affiliations: "1"
    equal_contribution: True
  - name: dominikmuhle
    affiliations: "1,2"
    equal_contribution: True
  - name: mateodemayo
    affiliations: "1,2"
  - name: janericlensen
    affiliations: "3"
  - name: danielcremers
    affiliations: "1,2"

affiliations:
  - name: tum
    length: short
  - name: mcml
    length: long
  - name: mpiinf
    length: short


description: "FlowCalib is a flow-matching approach to single-image camera calibration. Instead of a single deterministic prediction, it generates multiple plausible calibration hypotheses for a range of camera models. This improves calibration accuracy, especially for strong distortion and large fields of view. The hypotheses also provide a ray uncertainty that reduces the ATE of monocular SLAM by up to 80%."


links:
    - name: Project Page
      link: /publications/flowcalib/

citation: '@inproceedings{hilscher2027flowcalib,
  title={FlowCalib: Flow Matching for Single-View Camera Calibration},
  author={Hilscher, Nouri Alexander and Muhle, Dominik and de Mayo, Mateo and Lenssen, Jan Eric and Cremers, Daniel},
  booktitle={International Conference on 3D Vision (3DV)},
  year={2027}
}'
---


{% include_relative content.html %}

---
layout: publications
permalink: /publications/equifusion/
external_link: https://ceveloper.github.io/publications/equifusion/
date: 2026_09_01 # determines sorting just take the date of the first publication as YYYY_MM_DD
image: assets/teaser.png
image_mouseover: assets/method.pdf

title: "EquiFusion: Kinematics-Agnostic Human Motion
Prediction via Equivariant Latent Diffusions"
venue: ECCV, 2026
authors:
  - name: ceciliacurreli
    affiliations: "1,2"
  - name: florianhofherr
    affiliations: "1,2"
  - name: dominikmuhle
    affiliations: "1,2"
  - name: abhisheksaroha
    affiliations: "1,2"
  - name: riccardomarin
    affiliations: "1,2"
  - name: danielcremers
    affiliations: "1,2"

affiliations:
  - name: tum
    length: short
  - name: mcml
    length: long


description: "We introduce EquiFusion, the first model for SHMP that generalizes to unseen skeleton parameterization, i.e. kinematics. We unlock training on multiple datasets and inference on motion parametrized with different kinematics. EquiFusion is the first SHMP model to handle zero-shot novel kinematics and occluded limbs without explicit training, while achieving SOTA results on established benchmarks."


links:
    - name: Project Page
      link: https://ceveloper.github.io/publications/equifusion/
    - name: Paper
      link: https://arxiv.org/abs/2607.10984
      style: "bi bi-file-earmark-richtext"
    - name: Code
      link: https://github.com/Ceveloper/EquiFusion
      style: "bi bi-code-slash"
    - name: Demo
      link: https://huggingface.co/spaces/ceccurr/EquiFusion
      style: "🤗"

citation: '@inproceedings{curreli2026equifusion,
  title={EquiFusion: Kinematics-Agnostic Human Motion Prediction via Equivariant Latent Diffusions},
  author={Curreli, Cecilia and Hofherr, Florian and Muhle, Dominik and Saroha, Abhishek and Marin, Riccardo and Cremers, Daniel},
  booktitle={ECCV},
  year={2026}
}'
---
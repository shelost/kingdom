#!/bin/sh
# Run inside the kingdom-trailer folder on a machine that can reach cdn.midjourney.com.
# Shots 01-16: Midjourney Animate clips (variant 0). Shots 17-24: the full-size stills (build.py gives them a slow push-in).
mkdir -p clips && cd clips
curl -sfL -o 01.mp4 https://cdn.midjourney.com/video/7fbca477-aed2-454c-b4dc-a97d4bba1ac2/0.mp4
curl -sfL -o 02.mp4 https://cdn.midjourney.com/video/7faf1e94-979f-4a90-aa89-49b9bb08845e/0.mp4
curl -sfL -o 03.mp4 https://cdn.midjourney.com/video/6b757da2-0efe-4166-8166-36841dc33004/0.mp4
curl -sfL -o 04.mp4 https://cdn.midjourney.com/video/7981060d-7132-4d27-bde4-d171c8663b29/0.mp4
curl -sfL -o 05.mp4 https://cdn.midjourney.com/video/bec22a18-c752-4054-94d2-3c2e76968434/0.mp4
curl -sfL -o 06.mp4 https://cdn.midjourney.com/video/9d69e6ab-3a2a-46cd-b464-005480a0fad8/0.mp4
curl -sfL -o 07.mp4 https://cdn.midjourney.com/video/09d28847-46c6-4d7c-9374-c7d08650ac93/0.mp4
curl -sfL -o 08.mp4 https://cdn.midjourney.com/video/673e5c90-7697-4aa2-8557-746f670844e8/0.mp4
curl -sfL -o 09.mp4 https://cdn.midjourney.com/video/548057f7-4893-40d3-9f10-368623e189b1/0.mp4
curl -sfL -o 10.mp4 https://cdn.midjourney.com/video/54a89c56-be06-4f32-b7e8-7533c2731261/0.mp4
curl -sfL -o 11.mp4 https://cdn.midjourney.com/video/a9adc9aa-fcb6-4d9e-b629-e549df3372bd/0.mp4
curl -sfL -o 12.mp4 https://cdn.midjourney.com/video/4ba297c4-4d80-4a48-a1dd-6e47288da315/0.mp4
curl -sfL -o 13.mp4 https://cdn.midjourney.com/video/ef790674-1065-4368-bc17-37523a128c6a/0.mp4
curl -sfL -o 14.mp4 https://cdn.midjourney.com/video/21d15f69-a485-4035-9d66-404b13bbd77d/0.mp4
curl -sfL -o 15.mp4 https://cdn.midjourney.com/video/fb4586ed-36ab-489e-ab16-cbe1491c239c/0.mp4
curl -sfL -o 16.mp4 https://cdn.midjourney.com/video/c8531232-7a04-4295-adbc-a68259d73d33/0.mp4
curl -sfL -o 17.png https://cdn.midjourney.com/8df3d011-141a-4860-a394-2ead4a2d7bee/0_0.png
curl -sfL -o 18.png https://cdn.midjourney.com/d44db224-f807-4411-947f-bcecc379e1d9/0_2.png
curl -sfL -o 19.png https://cdn.midjourney.com/bd0da277-e03f-474d-ab7c-54dd10c75130/0_1.png
curl -sfL -o 20.png https://cdn.midjourney.com/d06f69e6-4fba-4064-a4f5-8f3a82eaded3/0_1.png
curl -sfL -o 21.png https://cdn.midjourney.com/8c2a4fc8-f72d-4b92-8b08-a03e2812a963/0_0.png
curl -sfL -o 22.png https://cdn.midjourney.com/328f6b39-5c2c-4679-b141-54c4134aa55e/0_0.png
curl -sfL -o 23.png https://cdn.midjourney.com/4955fa8b-f436-4b5c-ad45-0281f352cd49/0_2.png
curl -sfL -o 24.png https://cdn.midjourney.com/b08067ba-e1de-48c1-b349-de4e36406864/0_1.png
cd .. && cp -R fonts clips/
echo 'now run: python3 build.py clips kingdom-trailer-16x9.mp4 && python3 build.py clips kingdom-trailer-9x16.mp4 --vertical'

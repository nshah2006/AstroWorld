import type { LegalDocument } from "./documents";

/** From the header and licence text of src/sky/catalog.ts. The BSD licence requires its full text in the app. */
export const CREDITS: LegalDocument = {
  title: "Credits",
  sections: [
    { body: ["The starmap is drawn from open astronomical data. Thank you to the people who compile it and share it."] },
    {
      heading: "Messier objects",
      body: [
        "From d3-celestial by Olaf Frohn, which draws on SEDS (messier.seds.org). M76 and M97 use visual magnitudes from OpenNGC. BSD 3-Clause licence, in full below.",
      ],
      link: { label: "d3-celestial on GitHub", url: "https://github.com/ofrohn/d3-celestial" },
    },
    {
      heading: "Star names",
      body: [
        "IAU Catalog of Star Names, 4 April 2022, by the IAU Working Group on Star Names. Licensed under CC BY 4.0. AstroWorld uses a selection of the stars, reformatted for the app.",
      ],
      link: { label: "CC BY 4.0 licence", url: "https://creativecommons.org/licenses/by/4.0/" },
    },
    {
      heading: "Stars known by Bayer designation",
      body: ["Yale Bright Star Catalogue, 5th edition (CDS catalogue V/50)."],
    },
    {
      heading: "d3-celestial licence",
      body: `Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`.split("\n\n"),
    },
  ],
};

// Wartime pictures, from the Library of Congress unless a url is given. b: battle and step (counted from 0), at: where it was made or what it shows, az: the way it looks.
const PICS = {
  pritchard: {n: 'The Pritchard House today', by: 'Photographer not known', d: '2018 or later', day: '1862-04-12', at: [39.143401, -78.196354], az: 285, fov: 34, small: 1, w: 750, h: 500, url: 'https://www.kernstownbattle.org/pritchard-house', from: 'About the house, from the Kernstown Battlefield Association',
    t: 'The brick house went up in 1854 on the low rise below Pritchard’s Hill. The family hid in the cellar during the fighting at Kernstown, and the rooms filled with wounded men afterward.', x: 'The porch was rebuilt using photographs from the 1890s. The 3D house follows this picture, with the missing back wing added from an older one.'},
  pritchard15: {n: 'The Pritchard House with its back wing', by: 'Photographer not known', d: 'before the wing was torn down', w: 1280, h: 853, url: 'https://www.dhr.virginia.gov/historic-registers/034-0003/', from: 'The battlefield’s Virginia register page',
    t: 'The lower wing at the far left is gone today. It stood two stories, with a tall chimney on its outer wall.', x: 'The note on the picture says 1969. The 2024 state register file says the wing came down in the 1950s, and the farm’s old barn in 1969.'},
  forbes62: {id: '2004661858', n: 'Winchester from the hill fort', by: 'Edwin Forbes', d: 'July 20, 1862', day: '1862-07-20', at: [39.1973, -78.1704], az: 157, w: 1024, h: 382,
    t: 'Forbes sat behind an earthwork and drew the whole town below him, steeples and all.',
    x: 'The catalog title puts this fort northeast of town. Forbes wrote “Blue Ridge” on the mountain behind the steeples, though, and it only lines up that way from the northwest, where Fort Milroy stands. So the pin is there.'},
  taylor64: {n: 'Prisoners in the courthouse yard', by: 'James E. Taylor', d: 'September 1864', day: '1864-09-25', at: [39.184638, -78.16538], az: 113, fov: 46, small: 1, w: 1280, h: 864, url: 'https://www.hmdb.org/m.asp?m=2659', from: 'About this sketch, at the courthouse marker',
    t: 'Confederate prisoners fill the fenced yard after Third Winchester while Union guards stand on the brick walk. Taylor drew it from Loudoun Street, looking east down the lane beside the courthouse, today’s Rouss Avenue.', x: 'This copy looks colored by a later hand. The courthouse, fence and lane in the 3D view were rebuilt from it. The pin is worked out from the angles in the drawing.'},
  forbeswall: {id: '2004661872', n: 'The charge on the stone wall', by: 'Edwin Forbes', d: 'March 23, 1862', b: ['k1', 3], at: [39.1534, -78.2168], w: 1024, h: 288,
    t: 'Union troops in the hollow, going for the stone wall on Sandy Ridge at First Kernstown. The mount says “West of the turnpike.”', x: 'The pin marks the wall on this map, not the exact spot where Forbes stood.'},
  waudwall: {id: '2004660452', n: 'The decisive charge at the stone wall', by: 'Alfred R. Waud', d: 'March 1862', b: ['k1', 4], w: 1024, h: 726,
    t: 'Another view of the fight for the wall at Kernstown. It ran across two pages of Harper’s Weekly on April 12, 1862.'},
  waudhq: {id: '2004660835', n: 'VI Corps headquarters as the battle opens', by: 'Alfred R. Waud', d: '1864', b: ['w3', 2], w: 722, h: 608,
    t: 'Officers and flags of the VI Corps on the move. The original is about three inches wide.', x: 'The catalog dates it to July 1864. The VI Corps fought at Winchester on September 19, so it is shown with that battle here.'},
  waudgrover: {id: '2004660486', n: 'Grover’s division in action', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 3], at: [39.1962, -78.1215], az: 299, w: 1024, h: 366,
    t: 'The XIX Corps facing the woods. Waud wrote on the back: “The woods filled with rebels who opened a most destructive fire on Grover, his line had to fall back in a hurry losing severely.”', x: 'Pinned behind the XIX Corps line on this map. The exact spot isn’t recorded.'},
  waudvt: {id: '2004660090', n: 'The charge of the 8th Vermont', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 5], w: 1024, h: 766,
    t: 'Waud’s note on the back: “About 3 p.m. the 8th Vermont took the double quick and being out of cartridges charged with the bayonet into the woods. The rest of the line followed and the position was carried.”'},
  waudfield: {id: '2004660468', n: 'The battlefield, with Winchester behind it', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 6], at: [39.1915, -78.133], az: 254, w: 1024, h: 365,
    t: 'The town is on the horizon, right of center. An arrow at the left points out a mansion on the Berryville Pike. Harper’s Weekly printed it as “Early’s Army falling back upon Winchester.”', x: 'Pinned from those two landmarks: east of town, north of the pike, looking west.'},
  waudcav: {id: '2004660055', n: 'The cavalry goes in', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 7], w: 1024, h: 460,
    t: 'Union cavalry advancing on Fitzhugh Lee and Lomax, with Custer marked by an arrow. Waud wrote that he had drawn only part of the line: “The bands played, and but for the firing it resembled a review.”'},
  waudfort: {id: '2004660831', n: 'Crook’s corps storming the fort', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 7], w: 1024, h: 810,
    t: 'Crook’s infantry going up toward a fort under the smoke. Waud didn’t say which fort.'},
  waudmich: {id: '2004660750', n: 'The 5th Michigan charging', by: 'Alfred R. Waud', d: 'September 19, 1864', b: ['w3', 7], w: 1024, h: 734,
    t: 'One of Custer’s Michigan cavalry regiments, sabers out. Waud gave the day but not the hour.'},
  waudvalley: {id: '2004660195', n: 'Following Early up the Valley', by: 'Alfred R. Waud', d: '1864', b: ['w3', 8], w: 1024, h: 662,
    t: 'What came next: Sheridan’s army on the move after the battle. Harper’s Weekly printed it on October 22, 1864.'},
  kurz: {id: '91481549', n: 'The battle as remembered in 1893', by: 'Kurz & Allison', d: 'Printed 1893', b: ['w3', 8], w: 1024, h: 810,
    t: 'A popular color print made almost 30 years later. It is a patriotic scene from the imagination, not an eyewitness view.'},
  bonsal: {n: 'Rebecca Wright Bonsal', by: 'Engraver not known', d: 'printed 1888', small: 1, w: 600, h: 650, url: 'https://www.loc.gov/resource/gdcmassbookdig.littlephilhistro01burr/?sp=211', from: 'Page 201 of Burr and Hinton, “Little Phil” and His Troopers, 1888, at the Library of Congress',
    t: 'The book prints this beside her own account, with the line “Mrs. McP. Bonsal, formerly Miss Wright, upon whose information Sheridan fought the battle of Winchester.”', x: 'It shows her about 24 years after the note. No wartime likeness with a clear record was found.'}
};
// Portraits for the unit cards: file, name, Library of Congress item.
const FACES = {
  early: ['Jubal Early', '2017897893'], gordon: ['John B. Gordon', '2018666535'], breck: ['John C. Breckinridge', '2018670277'], fitz: ['Fitzhugh Lee', '2018672542'], johnson: ['Edward Johnson', '2018670429'],
  hays: ['Harry Hays', '2019633427'], taylor: ['Richard Taylor', '2018666550'], trimble: ['Isaac Trimble', '2018672538'], wright: ['Horatio Wright', '2018666512'], emory: ['William Emory', '2022630734'],
  russell: ['David Russell', '2017659615'], merritt: ['Wesley Merritt', '2018666463'], averell: ['William Averell', '2018666391'], crook: ['George Crook', '2017893337'], milroy: ['Robert Milroy', '2018666465'],
  kimball: ['Nathan Kimball', '2018666446'], sullivan: ['Jeremiah Sullivan', '2017645685'], tyler: ['Erastus Tyler', '2022630733'], ggordon: ['George H. Gordon', '2025160830'], hatch: ['John P. Hatch', '2023632086'], mulligan: ['James Mulligan', '2018652602']
};
const FACE = {
  w3: {gor: 'gordon', bre: 'breck', lee: 'fitz', get: 'wright', ric: 'wright', gro: 'emory', dwi: 'emory', rus: 'russell', tho: 'crook', duv: 'crook', cus: 'merritt', dev: 'merritt', low: 'merritt', sch: 'averell', pow: 'averell'},
  w2: {hay: 'hays', gor: 'gordon', joh: 'johnson', mil: 'milroy'},
  k1: {kim: 'kimball', lef: 'sullivan', tyl: 'tyler'},
  w1: {tay: 'taylor', tri: 'trimble', nc21: 'trimble', ga21: 'trimble', ma2: 'ggordon', wi3: 'ggordon', hat: 'hatch'},
  k2: {gor: 'gordon', wha: 'breck', mul: 'mulligan', tho: 'crook', hay: 'crook', ave: 'averell'},
  rf: {inf: 'averell', hor: 'averell', hl: 'averell'}
};
FACE.dep63 = FACE.w2;

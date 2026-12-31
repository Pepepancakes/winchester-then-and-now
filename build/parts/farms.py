# Documented farms, houses and mills outside town. Each has its own mark; the survey's plain dot for it goes.
# kind farmstead: site/parts/farms.js holds the shapes, by name. Yaw turns the front (+z in the shape) toward where it faced.
def _farm(name,x,z,yaw,w,d,st,tint,note,drop=(),r=0):
    # drop: names on the old maps that this replaces; r: unnamed dots within this many metres go too
    n0=len(houses);houses[:]=[h for h in houses if not((h[0] in drop and math.hypot(h[2]-x,h[3]-z)<260) or (not h[0] and h[1]!='n' and math.hypot(h[2]-x,h[3]-z)<r))]
    print('farm',name,'replaces',n0-len(houses));MARK.append(['farmstead',name,x,z,yaw,w,d,st,tint,note])
_at=lambda n:next(h for h in houses if h[0]==n)
_dk=_at('Dinkle’s Barn');_ru=_at('J. Rutherford')
_farm('Hackwood',2464,-2623,38,18.4,11.2,2,2,'Built of stone about 1777 for John Smith, by Hessian and British prisoners it is said. At Third Winchester, Gordon’s men held the yard, outbuildings and stone walls until the Union attack that afternoon drove them back. The fight left the house partly ruined. It was restored and still stands. It sits on the building outline that best fits it today. The windows, the way it faces and the lines of the walls are guesses.',('Hackwood',),120)
_farm('Hackwood kitchen',2482,-2605,38,8.8,6.2,1,2,'Accounts mention outbuildings but don’t describe them. This one stands where an old-looking footprint is today. Its age, use and look are guesses.')
_farm('Hackwood barn',2471,-2533,-51,28.3,13.2,2,1,'A large building stands here today. That there was a barn on this spot in 1864, and its look, are guesses.')
_farm('Dinkle’s Barn',round(_dk[2],1),round(_dk[3],1),20,19,12,2,1,'The Army’s survey marks this barn by name. Ramseur’s division fought from rail breastworks on the Dinkle farm on the morning of September 19, 1864. The look and size are guesses.',('Dinkle’s Barn',))
_farm('Rutherford’s farmhouse',round(_ru[2],1),round(_ru[3],1),-41,13.4,8.4,2,0,'John Rutherford’s two-story brick house, built by about 1857 beside the turnpike. The fight of July 20, 1864 is named for his farm. It was pulled down about 1963. The spot is from the Army’s survey. Windows, porch and barn are guesses.',('J. Rutherford',),60)
_farm('Rose Hill',-5201,3182,6,15.9,6.4,2,1,'The Glass family’s farm, fought over on March 23, 1862. The front, of brick covered in stucco, was built by 1819, with a row of low attic windows. The log wing behind is from about 1797. The house still stands. The number of windows and the colors are guesses.',('Col. William Glass',),200)
_farm('Rose Hill kitchen',-5160,3187,88,8.8,6.2,1,2,'A stone summer kitchen, built about 1862.')
_farm('Rose Hill barn',-5163,3233,5,20.5,12.5,2,1,'A bank barn from about 1850 to 1860, still standing. Its look is simplified.')
_farm('Abram’s Delight',-53,1193,16,11.9,10,2,2,'Built of limestone for Isaac Hollingsworth in 1754, with a wing added by about 1800. It is the oldest house in Winchester and is a museum today. The wing’s depth and the yard are guesses.',('John Hollinger',),0)
_farm('Hollingsworth’s mill',-12,1213,-39,13.6,12.8,3,2,'The Hollingsworth family’s stone mill, still standing beside Abram’s Delight and placed on the nearest matching outline. Its windows and wheel are guesses.',(),0)
houses[:]=[h for h in houses if not(h[0]=='Mill' and math.hypot(h[2]-27,h[3]-1343)<20)]   # the same mill, 130 m off on the survey, by the same amount as the house
_farm('Springdale',-3782.6,7814.6,100,16.8,10,2,2,'Built of limestone in 1753 for John Hite, with lower wings. It still stands between the old Valley Pike and today’s interstate, and is placed on the outline that best fits it. The later porch and roof windows are left out. The number of windows and the yard are guesses.',(),75)
_farm('Springdale mill',-3966,7783,-17,16,12.8,3,2,'A stone mill with wooden gables, built about 1788 and still standing. Its windows and wheel are guesses, and its spot is good to about 60 yards.',('Bartonsville Mill',),45)
_farm('Millbank',7164.6,97.8,-67,16.2,8,2,0,'A brick house built about 1850 for Isaac Wood, facing the Opequon. It became a field hospital during Third Winchester. Union cavalry had burned the Wood family’s mill nearby two days before. The house still stands, without this porch.')
_farm('Stephenson house',4692,-6078,-60,9.2,6.6,2,2,'The Army’s survey marks John Stephenson’s house here. A county survey lists a Stephenson house, part stone and part frame, but whether it is this one isn’t certain. Its size and look are guesses.',('John Stephenson',),0)
_farm('Springdale on Babbs Run',-1829,-8589,-5,12.4,8,2,0,'A brick house built about 1820, with a lower service wing. The brick smokehouse is a little older. This is a different Springdale from the one at Bartonsville. The look is simplified.',(),60)

// One layout source for the game, the procedural scenery and the replay fixtures.
const Missions = {
 "ice":{
  "name":"霜桥双闸","no":"02","period":100,"first":82,"limit":1500,"target":335,
  "tiles":[
   ".##..#~~.#..#.",
   "....N.==...#..",
   ".#.#..~~#....#",
   "...#A.~~..##.E",
   "1.....~~#....#",
   "2.#.#.~~..##..",
   "...S..==...B..",
   ".#..#.~~.#..#."
  ]
 },
 "forge":{
  "name":"熔炉回响","no":"03","period":160,"first":160,"limit":1600,"target":420,
  "tiles":[
   "##....##...##.",
   "...#A...#.....",
   ".#...##..C.#..",
   "1..#..H..#..#E",
   "2#...#.#...#H.",
   "..C#....#.....",
   ".#...##...B.#.",
   "...#....#...#."
  ]
 }
}
if(typeof module!=='undefined')module.exports=Missions

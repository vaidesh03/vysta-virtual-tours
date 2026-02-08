import '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

// 1. Load the Model (Only once)
let modelPromise = null;

const loadModel = () => {
    if (!modelPromise) {
        modelPromise = cocoSsd.load();
    }
    return modelPromise;
};

// 2. The Main Function: Detect Objects
export const detectObjects = async (imageElement) => {
    const model = await loadModel();

    // 1. RUN DETECT WITH LOWER THRESHOLD
    // maxNumBoxes: 20 (find up to 20 things)
    // minScore: 0.2 (Show things even if only 20% confident)
    const predictions = await model.detect(imageElement, 20, 0.2);
    
    
const hotspots = predictions.map((pred) => {
        const x = pred.bbox[0] + (pred.bbox[2] / 2);
        const y = pred.bbox[1] + (pred.bbox[3] / 2);
        
        const width = imageElement.naturalWidth;
        const height = imageElement.naturalHeight;

        // Convert Pixel -> 3D Angle
        const yaw = (x / width) * (2 * Math.PI); 
        const pitch = ((height / 2) - y) / height * Math.PI;

        return {
            class: pred.class,
            score: pred.score,
            yaw: yaw,
            pitch: pitch
        };
    });

    // Filter: Only keep things that look like exits or landmarks
    // You can add more here later (e.g., "bed", "oven")
    const relevantObjects = hotspots.filter(item => 
        ['door', 'refrigerator', 'tv', 'couch', 'chair'].includes(item.class)
    );

    return relevantObjects;
};